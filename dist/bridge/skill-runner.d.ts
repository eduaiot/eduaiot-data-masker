export type DocMode = 'scan' | 'anonymize' | 'verify';
export interface SkillRunOptions {
    readonly inputs: readonly string[];
    readonly mode: DocMode;
    readonly outputDir?: string;
    readonly report?: string;
    readonly manifest?: string;
    readonly terms?: string;
    readonly seed?: string;
    readonly recursive?: boolean;
    readonly noInstall?: boolean;
}
export interface SkillRunResult {
    readonly ok: boolean;
    readonly exitCode: number;
    readonly skillDir: string;
    readonly stdout: string;
    readonly stderr: string;
    readonly command: string[];
}
/** 定位本机已安装的「敏感文件脱敏」Skill（不复制其源码，仅调用）。 */
export declare function resolveSkillDir(explicit?: string): string | null;
export declare function skillStatus(): {
    available: boolean;
    skillDir: string | null;
    detail: string;
};
/** 调用 Skill 的 run_anonymize.py，对齐 scan / anonymize / verify。 */
export declare function runSkillCli(options: SkillRunOptions): Promise<SkillRunResult>;
