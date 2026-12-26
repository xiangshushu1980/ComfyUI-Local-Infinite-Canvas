export async function probeIdle({ resourceKey }) {
  return { resourceKey, idle: true, observedAt: new Date().toISOString() };
}

export async function sampleGpuCleanup({ resourceKey, gpuUuid }) {
  return { resourceKey, gpuUuid, idle: true, observedAt: new Date().toISOString() };
}
