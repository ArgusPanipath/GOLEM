import { expect } from "chai";
import { ethers } from "hardhat";
import { PackageRegistry } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("PackageRegistry", function () {
    let packageRegistry: PackageRegistry;
    let admin: SignerWithAddress;
    let cerberus: SignerWithAddress;
    let argus: SignerWithAddress;
    let unauthorized: SignerWithAddress;

    const CERBERUS_ROLE = ethers.keccak256(ethers.toUtf8Bytes("CERBERUS_ROLE"));
    const ARGUS_ROLE = ethers.keccak256(ethers.toUtf8Bytes("ARGUS_ROLE"));

    beforeEach(async function () {
        [admin, cerberus, argus, unauthorized] = await ethers.getSigners();

        const PackageRegistry = await ethers.getContractFactory("PackageRegistry");
        packageRegistry = await PackageRegistry.deploy(admin.address);
        await packageRegistry.waitForDeployment();

        // Grant roles
        await packageRegistry.grantRole(CERBERUS_ROLE, cerberus.address);
        await packageRegistry.grantRole(ARGUS_ROLE, argus.address);
    });

    describe("Package Registration", function () {
        it("Should register a package with valid metadata", async function () {
            const name = "test-package";
            const version = "1.0.0";
            const merkleRoot = ethers.randomBytes(32);

            await expect(
                packageRegistry.connect(cerberus).registerPackage(name, version, merkleRoot)
            ).to.emit(packageRegistry, "PackageRegistered");

            // Match the contract's keccak256(abi.encodePacked(name, version))
            const packageId = ethers.solidityPackedKeccak256(
                ["string", "string"],
                [name, version]
            );

            const pkg = await packageRegistry.getPackage(packageId);
            expect(pkg.name).to.equal(name);
            expect(pkg.version).to.equal(version);
            expect(pkg.exists).to.be.true;
        });

        it("Should reject registration from unauthorized user", async function () {
            const name = "test-package";
            const version = "1.0.0";
            const merkleRoot = ethers.randomBytes(32);

            await expect(
                packageRegistry.connect(unauthorized).registerPackage(name, version, merkleRoot)
            ).to.be.reverted;
        });

        it("Should reject duplicate package registration", async function () {
            const name = "test-package";
            const version = "1.0.0";
            const merkleRoot = ethers.randomBytes(32);

            await packageRegistry.connect(cerberus).registerPackage(name, version, merkleRoot);

            await expect(
                packageRegistry.connect(cerberus).registerPackage(name, version, merkleRoot)
            ).to.be.revertedWith("Package already registered");
        });
    });

    describe("Package Updates", function () {
        it("Should update package metadata", async function () {
            const name = "test-package";
            const version = "1.0.0";
            const merkleRoot = ethers.randomBytes(32);

            await packageRegistry.connect(cerberus).registerPackage(name, version, merkleRoot);

            // Match the contract's keccak256(abi.encodePacked(name, version))
            const packageId = ethers.solidityPackedKeccak256(
                ["string", "string"],
                [name, version]
            );

            const newVersion = "1.0.1";
            const newMerkleRoot = ethers.randomBytes(32);

            await expect(
                packageRegistry.connect(cerberus).updatePackage(packageId, newVersion, newMerkleRoot)
            ).to.emit(packageRegistry, "PackageUpdated");

            const pkg = await packageRegistry.getPackage(packageId);
            expect(pkg.version).to.equal(newVersion);
        });
    });
});
