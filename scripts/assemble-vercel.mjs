import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();

const webDist = resolve(root, "apps/web/dist");
const dashboardDist = resolve(root, "apps/dashboard/dist");
const deploymentDist = resolve(root, "dist-deploy");

if (!existsSync(resolve(webDist, "index.html"))) {
  throw new Error("Public website build is missing. Build apps/web first.");
}

if (!existsSync(resolve(dashboardDist, "index.html"))) {
  throw new Error("Dashboard build is missing. Build apps/dashboard first.");
}

// Start with a clean deployment directory.
rmSync(deploymentDist, { recursive: true, force: true });

mkdirSync(deploymentDist, { recursive: true });

// Copy the public website to the deployment root.
cpSync(webDist, deploymentDist, { recursive: true });

// Copy the dashboard under /admin.
const adminDist = resolve(deploymentDist, "admin");

mkdirSync(adminDist, { recursive: true });

cpSync(dashboardDist, adminDist, { recursive: true });

console.info("Combined Vercel deployment assembled successfully.");
console.info(`Public website: ${deploymentDist}`);
console.info(`Admin dashboard: ${adminDist}`);
