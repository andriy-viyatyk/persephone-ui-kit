import ts from "typescript";

export interface Member {
    name: string;
    text: string;
    /** That of the code. */
    comment: string;
    declaration: ts.Declaration;
}

/** The declarations of a package's exports, short enough for a reference: no comments, no `| undefined`, nothing private. */
export class Types {
    private readonly checker: ts.TypeChecker;
    private readonly exports: Map<string, ts.Symbol>;
    /** Exported with `export { type … }`, also a class: it isn't there at run time. */
    private readonly onlyTypes: Set<string>;

    /** `known`: types of other packages, which have pages of their own. */
    constructor(entry: string, configFile: string, private readonly known: string[] = []) {
        const config = ts.readConfigFile(configFile, ts.sys.readFile);
        const root = configFile.replace(/[^\\/]+$/, "");
        const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
        const program = ts.createProgram([entry], { ...options, incremental: false, tsBuildInfoFile: undefined, noEmit: true });
        this.checker = program.getTypeChecker();
        const file = program.getSourceFile(entry)!;
        const symbols = this.checker.getExportsOfModule(this.checker.getSymbolAtLocation(file)!);
        this.exports = new Map(symbols.map((symbol) => [symbol.name, this.original(symbol)]));
        this.onlyTypes = new Set(symbols.filter((symbol) => symbol.declarations?.some(ts.isTypeOnlyExportDeclaration)).map(({ name }) => name));
    }

    get names(): string[] {
        return [...this.exports.keys()];
    }

    /** Whether a page can import it at run time. */
    isValue(name: string): boolean {
        const declaration = this.declarationOf(name);
        return !this.onlyTypes.has(name) && !ts.isInterfaceDeclaration(declaration) && !ts.isTypeAliasDeclaration(declaration);
    }

    /** The types that the printed ones name without being exports of the package, or of the grid's engine. */
    printMissing(names: string[]): string[] {
        const missing = new Map<string, string>();
        const visit = (node: ts.Node): void => {
            if (ts.isTypeReferenceNode(node) && ts.isIdentifier(node.typeName)) {
                const name = node.typeName.text;
                const found = this.checker.getSymbolAtLocation(node.typeName);
                const symbol = found && this.original(found);
                const declaration = symbol?.declarations?.[0];
                const isOwn = declaration && !/node_modules/.test(declaration.getSourceFile().fileName);
                if (isOwn && !ts.isTypeParameterDeclaration(declaration) && !this.exports.has(name) && !this.known.includes(name) && !missing.has(name)) {
                    missing.set(name, this.printDeclaration(name, declaration));
                }
            }
            ts.forEachChild(node, visit);
        };
        for (const name of names) {
            const declaration = this.declarationOf(name);
            const hasMembers = ts.isInterfaceDeclaration(declaration) || ts.isClassDeclaration(declaration);
            const parts = hasMembers ? this.members(declaration).map((one) => one.declaration) : [declaration];
            for (const part of parts) visitSignature(part, visit);
        }
        return [...missing.values()];
    }

    /** The fields of an interface, or the public members of a class, with their comments in the code. */
    membersOf(name: string): Member[] {
        return this.members(this.declarationOf(name));
    }

    /** `comment` says which members need their comment from the code behind them. */
    print(name: string, comment: (member: string) => boolean = () => false, shorten = oneLine): string {
        return this.printDeclaration(name, this.declarationOf(name), comment, shorten);
    }

    private printDeclaration(name: string, declaration: ts.Declaration, comment = (_member: string) => false, shorten = oneLine): string {
        if (ts.isInterfaceDeclaration(declaration)) return this.block(`interface ${name}${generics(declaration)}`, declaration, comment, shorten);
        if (ts.isClassDeclaration(declaration)) return this.block(`class ${name}${generics(declaration)}`, declaration, comment, shorten);
        if (ts.isTypeAliasDeclaration(declaration)) return `type ${name}${generics(declaration)} = ${text(declaration.type)};`;
        if (ts.isFunctionDeclaration(declaration)) return `function ${name}${this.signature(declaration)};`;
        if (ts.isVariableDeclaration(declaration)) {
            const type = this.checker.typeToString(this.checker.getTypeAtLocation(declaration));
            return `const ${name}: ${type};`;
        }
        throw new Error(`${name}: ${ts.SyntaxKind[declaration.kind]} can't be printed yet.`);
    }

    private block(head: string, declaration: ts.InterfaceDeclaration | ts.ClassDeclaration, comment: (member: string) => boolean, shorten: (comment: string) => string): string {
        const lines = this.members(declaration).map((one) => `    ${one.text}${comment(one.name) && one.comment ? ` // ${shorten(one.comment)}` : ""}`);
        if (ts.isClassDeclaration(declaration)) {
            const made = this.onlyTypes.has(declaration.name?.text ?? "") ? undefined : this.constructorOf(declaration);
            if (made && !(ts.getCombinedModifierFlags(made) & ts.ModifierFlags.Private)) lines.unshift(`    constructor(${this.parameters(made)});`);
            const statics = declaration.members.filter((one) => ts.getCombinedModifierFlags(one) & ts.ModifierFlags.Static && !isHidden(one));
            lines.unshift(
                ...statics.map((one) => {
                    const symbol = this.checker.getSymbolAtLocation(one.name!)!;
                    const text = this.commentOf(symbol);
                    return `    static ${this.member(symbol, one, true)}${text && comment(symbol.name) ? ` // ${shorten(text)}` : ""}`;
                }),
            );
        }
        return `${head} {\n${lines.join("\n")}\n}`;
    }

    private members(declaration: ts.Declaration): Member[] {
        const isClass = ts.isClassDeclaration(declaration);
        const members = this.checker.getTypeAtLocation(declaration).getProperties();
        return members.flatMap((symbol) => {
            // Of an overloaded method all; of a getter and a setter only the first.
            const all = (symbol.declarations ?? []).filter((one) => !isHidden(one));
            const declarations = all.every(ts.isMethodDeclaration) ? all.filter((one, _, { length }) => length === 1 || !one.body) : all.slice(0, 1);
            if (isClass && declarations.some((one) => isOfView(one))) return [];
            return declarations.map((one) => ({
                name: symbol.name,
                text: this.member(symbol, one, one.parent === declaration),
                comment: this.commentOf(symbol),
                declaration: one,
            }));
        });
    }

    private member(symbol: ts.Symbol, declaration: ts.Declaration, isOwn: boolean): string {
        const { name } = symbol;
        if (ts.isMethodDeclaration(declaration) || ts.isMethodSignature(declaration)) {
            return `${name}${declaration.questionToken ? "?" : ""}${this.signature(declaration)};`;
        }
        if (ts.isGetAccessorDeclaration(declaration) || ts.isPropertySignature(declaration) || ts.isPropertyDeclaration(declaration)) {
            const isReadonly =
                ts.isGetAccessorDeclaration(declaration)
                    ? !symbol.declarations!.some(ts.isSetAccessorDeclaration)
                    : ts.getCombinedModifierFlags(declaration) & ts.ModifierFlags.Readonly;
            const isOptional = !ts.isGetAccessorDeclaration(declaration) && declaration.questionToken;
            // What a generic base declares with its own parameters is said with those of the class that is printed.
            const type = isOwn || !hasParameterOf(declaration) ? this.type(declaration, declaration.type) : this.typeOf(symbol, declaration);
            return `${isReadonly ? "readonly " : ""}${name}${isOptional ? "?" : ""}: ${type};`;
        }
        throw new Error(`${name}: ${ts.SyntaxKind[declaration.kind]} can't be printed yet.`);
    }

    private signature(declaration: ts.SignatureDeclaration): string {
        return `${generics(declaration)}(${this.parameters(declaration)}): ${declaration.type ? text(declaration.type) : "void"}`;
    }

    private parameters(declaration: ts.SignatureDeclaration): string {
        return declaration.parameters
            .map((one) => {
                const isOptional = one.questionToken || one.initializer;
                return `${one.dotDotDotToken ? "..." : ""}${text(one.name)}${isOptional ? "?" : ""}: ${this.type(one, one.type)}`;
            })
            .join(", ");
    }

    /** As it is written. An option that may be left out may be undefined too, so that isn't said. */
    private type(declaration: ts.Declaration, node: ts.TypeNode | undefined): string {
        if (!node) return this.checker.typeToString(this.checker.getTypeAtLocation(declaration), declaration, FULL).replace(/^true|false$/, "boolean");
        if (!ts.isUnionTypeNode(node)) return text(node);
        const isOptional = "questionToken" in declaration && declaration.questionToken;
        const parts = isOptional ? node.types.filter((one) => one.kind !== ts.SyntaxKind.UndefinedKeyword) : [...node.types];
        if (parts.length > 1) return parts.map(text).join(" | ");
        return text(ts.isParenthesizedTypeNode(parts[0]!) ? parts[0].type : parts[0]!);
    }

    private typeOf(symbol: ts.Symbol, declaration: ts.Declaration): string {
        const type = this.checker.getTypeOfSymbolAtLocation(symbol, declaration);
        const shown = "questionToken" in declaration ? this.checker.getNonNullableType(type) : type;
        const isNull = shown !== type && type.isUnion() && type.types.some((one) => one.flags & ts.TypeFlags.Null);
        return this.checker.typeToString(shown, declaration, FULL) + (isNull ? " | null" : "");
    }

    /** The comment of an export. */
    commentFor(name: string): string {
        return this.commentOf(this.exports.get(name)!);
    }

    private commentOf(symbol: ts.Symbol): string {
        return ts.displayPartsToString(symbol.getDocumentationComment(this.checker));
    }

    /** Its own one, or that of the class it extends. */
    private constructorOf(declaration: ts.ClassLikeDeclaration): ts.ConstructorDeclaration | undefined {
        const own = declaration.members.find((one) => ts.isConstructorDeclaration(one));
        if (own) return own;
        const base = declaration.heritageClauses?.find((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword)?.types[0];
        const found = base && this.checker.getTypeAtLocation(base).symbol?.valueDeclaration;
        return found && ts.isClassLike(found) ? this.constructorOf(found) : undefined;
    }

    private declarationOf(name: string): ts.Declaration {
        const symbol = this.exports.get(name);
        const declaration = symbol?.declarations?.[0];
        if (!declaration) throw new Error(`The package has no export "${name}".`);
        return declaration;
    }

    private original(symbol: ts.Symbol): ts.Symbol {
        return symbol.flags & ts.SymbolFlags.Alias ? this.checker.getAliasedSymbol(symbol) : symbol;
    }
}

function generics(declaration: { typeParameters?: ts.NodeArray<ts.TypeParameterDeclaration> | undefined }): string {
    return declaration.typeParameters ? `<${declaration.typeParameters.map(text).join(", ")}>` : "";
}

const FULL = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;

function hasParameterOf(declaration: ts.PropertyDeclaration | ts.PropertySignature | ts.GetAccessorDeclaration): boolean {
    const { parent } = declaration;
    const names = "typeParameters" in parent ? (parent.typeParameters?.map((one) => one.name.text) ?? []) : [];
    return names.some((name) => new RegExp(`\\b${name}\\b`).test(declaration.type?.getText() ?? ""));
}

/** Visits its types, not its body. */
function visitSignature(declaration: ts.Declaration, visit: (node: ts.Node) => void): void {
    ts.forEachChild(declaration, (node) => {
        if (!ts.isBlock(node)) visit(node);
    });
}

const oneLine = (comment: string) => comment.replace(/\s*\n\s*/g, " ");

/** Its first sentence, and the one with the default, on one line. */
export function firstSentence(comment: string): string {
    const [first = "", ...others] = comment.split(/\n\s*\n|```/);
    const sentences = (paragraph: string) => oneLine(paragraph).replaceAll("**", "").match(/.+?(?:[^.\s]{2}[.!?](?=\s|$)|$)\s*/g) ?? [];
    const [sentence = "", ...rest] = sentences(first).map((one) => one.trim());
    // What it is without the option matters as much.
    const known = /\bdefaults?\b/i.test(sentence) ? undefined : [...rest, ...others.flatMap(sentences)].find((one) => /^(It )?(On by )?defaults?\b/i.test(one.trim()));
    return [sentence, known?.trim()].filter(Boolean).join(" ").replace(/[.:]$/, "");
}

const printer = ts.createPrinter({ removeComments: true });

function text(node: ts.Node): string {
    return printer.printNode(ts.EmitHint.Unspecified, node, node.getSourceFile()).replace(/\s*\n\s*/g, " ");
}

function isHidden(declaration: ts.Declaration): boolean {
    const flags = ts.getCombinedModifierFlags(declaration);
    return Boolean(flags & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)) || ts.getJSDocTags(declaration).some((tag) => tag.tagName.text === "internal");
}

/** What every layer has for the others, in `floating/layers.ts`. */
const LAYER = ["isModal", "holds", "closeByPress"];

/** root, mount, update and dispose are the same everywhere; the index describes them once. */
function isOfView(declaration: ts.Declaration): boolean {
    const { parent } = declaration;
    const isBase = ts.isClassDeclaration(parent) && parent.name?.text === "View";
    const name = ts.getNameOfDeclaration(declaration)?.getText();
    return isBase || ["mount", "update", "dispose", ...LAYER].includes(name ?? "");
}
