export interface DepthLimits {
    readonly nesting: number;

    readonly tree: number;
}

export const DEPTH_LIMITS: DepthLimits = { nesting: 1000, tree: 1000 };
