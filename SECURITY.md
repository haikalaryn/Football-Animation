# Security policy

## Supported versions

Fixes go to the latest version on the `main` branch. Older copies are not patched, so update with `git pull` before reporting.

## Report a vulnerability

Please do not describe the problem in a public issue. Use the [private report form](https://github.com/haikalaryn/Football-Animation/security/advisories/new) instead.

Include:

- what an attacker could do
- the steps, prompt, plan or file that triggers it
- your operating system, Node.js version and browser

This is a small project maintained in spare time, so there is no guaranteed response time. Please allow a reasonable time for a fix before publishing details.

## What counts

The project runs on your own computer and has no server or accounts. The most relevant problems are:

- a prompt, JSON plan or character file (`.glb`, `.fbx`) that runs code or reads or writes files it should not
- generated HTML that runs injected script or sends data elsewhere
- a vulnerability in the bundled Three.js or fflate code that can be reached from this project

Character files are parsed by third-party loaders, and FBX 6.1 files are opened in Blender. Only use files from sources you trust.

A wrong animation or a normal crash is a [regular bug](https://github.com/haikalaryn/Football-Animation/issues/new/choose).
