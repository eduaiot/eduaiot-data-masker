import { maskText } from '../engine/mask.js';
export declare function isTextFile(path: string): boolean;
export declare function createOutputDir(custom?: string): string;
export declare function maskFile(sourcePath: string, outputDir?: string): {
    source: string;
    output: string;
    replacements: number;
    mapping: ReturnType<typeof maskText>['mapping'];
};
export declare function maskFiles(sourcePaths: readonly string[], outputDir?: string): {
    outputDir: string;
    files: Array<{
        source: string;
        output: string;
        replacements: number;
    }>;
    mapping: ReturnType<typeof maskText>['mapping'];
};
export declare function unmaskFile(sourcePath: string, outputDir?: string): {
    source: string;
    output: string;
};
export declare function copySidecar(sourcePath: string, outputDir: string): string;
