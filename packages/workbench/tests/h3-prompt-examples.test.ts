import test from "node:test";
import assert from "node:assert/strict";
import { h3PromptIssue } from "@infinite-canvas/shared/local-workflow";
import { h3PromptExamples } from "../src/services/api/h3-prompt-examples";

test("curated prompts satisfy current image-only Ref2VA contract", () => {
    assert.equal(new Set(h3PromptExamples.map(item => item.id)).size, h3PromptExamples.length);
    for (const item of h3PromptExamples) {
        assert.equal(item.mode, "Ref2VA");
        assert.equal(h3PromptIssue(item.prompt, item.references.length), undefined, item.id);
        assert.doesNotMatch(item.prompt, /<(Audio|Video) \d+>/);
        assert.ok(item.references.length >= 1 && item.references.length <= 4);
        assert.ok(item.lesson && item.review && item.sourceUrl);
    }
});
