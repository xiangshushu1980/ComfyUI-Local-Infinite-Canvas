import { lstat, readFile, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { homedir } from "node:os";

const leaseFile = process.env.CANVAS_STRATA_LEASE_FILE || join(homedir(), ".local/state/canvas-lab/strata-qwen4-512k-lease.json");
const hiveUrl = (process.env.CANVAS_HIVE_URL || "http://127.0.0.1:3190").replace(/\/$/, "");

function refuse(reason) {
    process.stderr.write("Strata GPU lease denied: " + reason + "\n");
    process.exitCode = 1;
}

try {
    const dir = await stat(dirname(leaseFile));
    if ((dir.mode & 0o077) !== 0) throw new Error("lease directory permissions must be 0700");
    const file = await lstat(leaseFile);
    if (!file.isFile() || file.isSymbolicLink() || (file.mode & 0o077) !== 0 || file.size > 4096)
        throw new Error("lease file must be a private regular file");
    if (typeof process.getuid === "function" && file.uid !== process.getuid())
        throw new Error("lease file owner mismatch");
    const lease = JSON.parse(await readFile(leaseFile, "utf8"));
    if (lease.version !== 1 || !/^[a-f0-9-]{36}$/i.test(lease.id) ||
        typeof lease.owner !== "string" || !lease.owner.startsWith("canvas-lab-strata-") ||
        !Array.isArray(lease.resources) || lease.resources.length !== 1 || lease.resources[0] !== "gpu:0" ||
        !(Date.parse(lease.expiresAt) > Date.now()))
        throw new Error("lease identity or expiry invalid");

    const response = await fetch(hiveUrl + "/api/resources/occupancy", { signal: AbortSignal.timeout(3000) });
    if (!response.ok) throw new Error("Hive occupancy HTTP " + response.status);
    const occupancy = await response.json();
    if (!occupancy.leases || typeof occupancy.leases !== "object" || Array.isArray(occupancy.leases))
        throw new Error("Hive occupancy response invalid");
    const current = occupancy.leases[lease.id];
    if (!current || current.id !== lease.id || current.owner !== lease.owner ||
        !Array.isArray(current.resources) || !current.resources.includes("gpu:0") ||
        !(Date.parse(current.expiresAt) > Date.now()))
        throw new Error("matching live Hive GPU lease not found");
    const active = Object.values(occupancy.leases).filter(item =>
        Array.isArray(item.resources) && item.resources.some(resource => resource === "gpu:0" || resource === "gpu:exclusive"));
    if (active.length !== 1 || active[0].id !== lease.id)
        throw new Error("GPU lease is not exclusive");
    process.stdout.write("Canvas Lab Hive GPU lease verified\n");
} catch (error) {
    refuse(error instanceof Error ? error.message : "verification failed");
}
