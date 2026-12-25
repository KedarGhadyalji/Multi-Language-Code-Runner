// How much history each user keeps. Older runs are deleted as new ones are saved.
export const MAX_SAVED_RUNS = 50;

// Also a cap on total size, so very large outputs cannot make a save read more than Convex allows.
export const MAX_SAVED_CHARS = 3_000_000;
