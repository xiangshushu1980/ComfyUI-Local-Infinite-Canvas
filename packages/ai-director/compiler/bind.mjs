// Use the same registry, context and transformation as POST /v1/videos.
import fs from 'node:fs';
import { ensureFrameAlignmentPrompt } from '../../../comfyui-gateway/src/prompt-optimizer.js';
import { applyBindings, buildContext } from '../../../comfyui-gateway/src/bindings.js';
import { createHash } from 'node:crypto';

const workflows = new URL('../../../comfyui-gateway/workflows/', import.meta.url);
const registry = JSON.parse(fs.readFileSync(new URL('registry.json', workflows)));
const sha = value => createHash('sha256').update(value).digest('hex');
const spec = JSON.parse(fs.readFileSync(0, 'utf8'));
const { model, prompt, size, seconds, params } = spec.body;
const entry = registry.workflows.find(item => item.id === model);
const paramDefs = new Map(entry.parameters.map(p => [p.key, p]));
for (const [key, value] of Object.entries(params)) {
  if (key === 'frameMode' && model === 'video-h3-frames' && ['first','last','both'].includes(value)) continue;
  const p = paramDefs.get(key);
  if (!p || p.type !== 'number' || !Number.isFinite(value) || value < p.min || value > p.max ||
      Math.abs((value - p.min) / p.step - Math.round((value - p.min) / p.step)) > 1e-8) {
    throw Error('invalid generation parameter: ' + key);
  }
}
const effective = Object.fromEntries([...paramDefs.values()].map(p => [p.key, params[p.key] ?? p.default]));
if (effective.transition_step >= effective.steps || effective.w_min > effective.w_max)
  throw Error('inconsistent sampler parameters');
const template = fs.readFileSync(new URL(entry.file, workflows));
const context = buildContext({ prompt, size, seconds, params, uploadedImages: spec.images.map(name => ({name})) });
const graph = applyBindings(JSON.parse(template), entry, context, {logger: {warn(message) {throw Error(message);}}});
const target = entry.bindings.length;
const inputs = graph[target.node].inputs;
if (inputs.task_type !== spec.mode || inputs.prompt !== prompt || entry.bindings.length.fps !== 24)
  throw Error('H3 registry binding changed');
if (model === 'video-h3-frames' && ensureFrameAlignmentPrompt(prompt, spec.mode, inputs[target.input] / 24) !== prompt)
  throw Error('reviewed keyframe alignment header disagrees with frame mode or effective duration');
const fps = Object.values(graph).filter(n => n.class_type === 'VHS_VideoCombine').map(n => n.inputs.frame_rate);
if (fps.length !== 1 || fps[0] !== 24) throw Error('output frame rate changed');
process.stdout.write(JSON.stringify({frame_count: inputs[target.input], template_sha256: sha(template),
  registry_entry_sha256: sha(JSON.stringify(entry)), graph}));
