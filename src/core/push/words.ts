import type { Translations } from "../words"

/** The translations of the push tools' words: their titles and intents, and the words their descriptions write. */
export const PUSH_TRANSLATIONS: Translations = {
  ja: {
    "Read what a push would send": "push で送られる内容を読む",
    "Push the previewed branches": "プレビューしたブランチを push する",
    "About to push branches": "ブランチを push しようとしています",
    "About to push {branch} to {remote}": "{branch} を {remote} に push しようとしています",
    "About to push {count} branches to {remote}": "{count} 本のブランチを {remote} に push しようとしています",
    "About to force push {branch} to {remote}": "{branch} を {remote} に force push しようとしています",
    "About to force push {count} branches to {remote}":
      "{count} 本のブランチを {remote} に force push しようとしています",
    "About to push {count} branches to {remote}, {forced} of them by force":
      "{count} 本のブランチを {remote} に push しようとしています（うち {forced} 本は force push）",
    Branches: "送るブランチ",
    "force: {force}": "force push: {force}",
    "new: {create}": "新規: {create}",
    "fast forward: {fast_forward}": "fast-forward: {fast_forward}",
    "force: {force}; new: {create}": "force push: {force}; 新規: {create}",
    "force: {force}; fast forward: {fast_forward}": "force push: {force}; fast-forward: {fast_forward}",
    "new: {create}; fast forward: {fast_forward}": "新規: {create}; fast-forward: {fast_forward}",
    "force: {force}; new: {create}; fast forward: {fast_forward}":
      "force push: {force}; 新規: {create}; fast-forward: {fast_forward}",
  },
}
