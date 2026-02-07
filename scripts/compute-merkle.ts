import { ethers } from "ethers";
import * as fs from "fs";
import * as path from "path";
import * as crypto from "crypto";
// @ts-ignore
import { MerkleTree } from "merkletreejs";

/**
 * Merkle Root Computation Utility for CERBERUS
 * 
 * Usage:
 * npx ts-node scripts/compute-merkle.ts <package-directory>
 */

async function main() {
    const packageDir = process.argv[2];
    if (!packageDir) {
        console.error("Usage: npx ts-node scripts/compute-merkle.ts <package-directory>");
        process.exit(1);
    }

    if (!fs.existsSync(packageDir)) {
        console.error(`Error: Directory not found: ${packageDir}`);
        process.exit(1);
    }

    console.log(`🔍 Computing Merkle root for: ${packageDir}`);
    const root = await computeMerkleRoot(packageDir);
    console.log(`\n✅ Merkle Root: ${root}`);
}

async function computeMerkleRoot(dirPath: string): Promise<string> {
    const fileHashes: Buffer[] = [];

    // Recursively find all files
    const getAllFiles = (dir: string, allFiles: string[] = []) => {
        const files = fs.readdirSync(dir);
        files.forEach(file => {
            const name = path.join(dir, file);
            if (fs.statSync(name).isDirectory()) {
                getAllFiles(name, allFiles);
            } else {
                allFiles.push(name);
            }
        });
        return allFiles;
    };

    const files = getAllFiles(dirPath);
    console.log(`   Found ${files.length} files`);

    for (const file of files) {
        const content = fs.readFileSync(file);
        const relativePath = path.relative(dirPath, file).replace(/\\/g, '/');

        // Hash content + relative path to ensure structure is preserved
        const hash = crypto.createHash('sha256');
        hash.update(relativePath);
        hash.update(content);
        fileHashes.push(hash.digest());
    }

    // Sort hashes for deterministic results
    fileHashes.sort(Buffer.compare);

    const tree = new MerkleTree(fileHashes, (data: any) => crypto.createHash('sha256').update(data).digest(), { sortPairs: true });
    return '0x' + tree.getRoot().toString('hex');
}

if (require.main === module) {
    main().catch(console.error);
}

export { computeMerkleRoot };
