---
title: Run the Demo
sidebar_position: 1
---

The Demo is a Dextinity application that uses most features of Dextinity.
It's in the `demo/` folder of the [Dextinity repository](https://github.com/vivid-planet/dextinity) and uses the packages from the same repository.
Run it to try Dextinity and to see how a feature is used in an application.

## Requirements

- [Docker](https://www.docker.com/products/docker-desktop)
- [nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

:::tip

Use [Deeper Shell Integration](https://github.com/nvm-sh/nvm#deeper-shell-integration) to switch to the Node.js version of a project automatically.

:::

## Installation

Clone the repository and run the install script:

```bash
git clone https://github.com/vivid-planet/dextinity.git
cd dextinity
./install.sh
```

The script installs the Node.js version and the dependencies, and creates the local configuration files.

The script switches to the Node.js version only inside its own shell. Switch to it in your terminal as well, then build the packages:

```bash
nvm use
pnpm run build:packages
```

Run `./install.sh` and `pnpm run build:packages` again after you pull changes.

## Start the Demo

The Demo consists of several processes: Docker containers for the database and imgproxy, the API, the admin, the site, Storybooks and code generators.
[dev-process-manager](https://dev-process-manager.com/) (dev-pm) starts them all:

```bash
pnpm exec dev-pm start @demo
```

| Service | URL                               |
| ------- | --------------------------------- |
| Admin   | http://localhost:8000             |
| API     | http://localhost:4000/api/graphql |
| Site    | http://localhost:3000             |

The admin requires a login. Choose the user "Admin" on the login page. See [How to reach the services](application-structure#how-to-reach-the-services) for how the login works.

If another application already uses these ports, run `pnpm run assign-ports` before starting the Demo. It moves all ports by the same offset, for example the admin to http://localhost:8100.

## Add example content

The database is empty at first. Once the API is running, fill it with example content:

```bash
pnpm --filter dextinity-demo-api run fixtures
```

This deletes all existing data in the Demo database first.

## Manage the processes

List the processes and their status:

```bash
pnpm exec dev-pm status
```

Show the logs of a process:

```bash
pnpm exec dev-pm logs demo-api
```

Restart a process:

```bash
pnpm exec dev-pm restart demo-api
```

Stop all processes:

```bash
pnpm exec dev-pm shutdown
```

All processes and process groups are defined in `dev-pm.config.ts` in the root of the repository.
