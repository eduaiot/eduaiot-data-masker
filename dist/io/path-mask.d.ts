export declare function maskPath(target: string): Promise<{
    outputDir: string;
    textCount: number;
    officeCount: number;
    skipped: number;
    replacements: number;
    officeMessage: string;
}>;
