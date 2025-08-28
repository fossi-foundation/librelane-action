import * as core from "@actions/core";
import * as github from "@actions/github";
import * as exec from "@actions/exec"
import * as lib from "@fossi-foundation/github-action-lib"

try {
    const repo = core.getInput("repo");
    const branch = core.getInput("branch");
    const workingDirectory = core.getInput("working-directory");
    const args = core.getInput("arguments", { required: true });

    core.info(`${args}`);

    let ret = await exec.exec(`git -c advice.detachedHead=false clone ${repo} --branch ${branch} --depth 1 /opt/librelane`);
    if (ret !== 0) {
        throw new Error(`Failed to clone repository: ${repo}`);
    }

    await lib.nix_ensure(`
        extra-substituters = https://nix-cache.fossi-foundation.org
        extra-trusted-public-keys = nix-cache.fossi-foundation.org:3+K59iFwXqKsL7BNu6Guy0v+uTlwsxYQxjspXzqLYQs=
    `);

    await lib.restore_nixstore();

    ret = await exec.exec(`nix-shell /opt/librelane --run "librelane ${args}"`, [], { cwd: workingDirectory });
    if (ret !== 0) {
        throw new Error(`Failed to run librelane`);
    }

    await lib.cache_nixstore();
} catch (error) {
    core.setFailed(error.message);
}