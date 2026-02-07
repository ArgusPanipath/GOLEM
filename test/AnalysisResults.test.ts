import { expect } from "chai";
import { ethers } from "hardhat";
import { AnalysisResults } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("AnalysisResults", function () {
    let analysisResults: AnalysisResults;
    let admin: SignerWithAddress;
    let argus: SignerWithAddress;
    let unauthorized: SignerWithAddress;

    const ARGUS_ROLE = ethers.keccak256(ethers.toUtf8Bytes("ARGUS_ROLE"));

    beforeEach(async function () {
        [admin, argus, unauthorized] = await ethers.getSigners();

        const AnalysisResults = await ethers.getContractFactory("AnalysisResults");
        analysisResults = await AnalysisResults.deploy(admin.address);
        await analysisResults.waitForDeployment();

        await analysisResults.grantRole(ARGUS_ROLE, argus.address);
    });

    describe("Single Analysis Submission", function () {
        it("Should submit analysis result", async function () {
            const packageId = ethers.randomBytes(32);
            const threatLevel = 2; // MEDIUM
            const threatScore = 50;
            const ipfsCid = "QmTest123";

            await expect(
                analysisResults.connect(argus).submitAnalysis(packageId, threatLevel, threatScore, ipfsCid)
            ).to.emit(analysisResults, "AnalysisSubmitted");
        });

        it("Should reject submission from unauthorized user", async function () {
            const packageId = ethers.randomBytes(32);
            const threatLevel = 2;
            const threatScore = 50;
            const ipfsCid = "QmTest123";

            await expect(
                analysisResults.connect(unauthorized).submitAnalysis(packageId, threatLevel, threatScore, ipfsCid)
            ).to.be.reverted;
        });
    });

    describe("Batch Analysis Submission", function () {
        it("Should submit batch of analyses", async function () {
            const count = 5;
            const packageIds = Array(count).fill(0).map(() => ethers.randomBytes(32));
            const threatLevels = Array(count).fill(2);
            const threatScores = Array(count).fill(50);
            const ipfsCids = Array(count).fill(0).map((_, i) => `QmTest${i}`);

            await expect(
                analysisResults.connect(argus).submitBatchAnalysis(
                    packageIds,
                    threatLevels,
                    threatScores,
                    ipfsCids
                )
            ).to.emit(analysisResults, "BatchAnalysisSubmitted");
        });

        it("Should reject batch with mismatched array lengths", async function () {
            const packageIds = [ethers.randomBytes(32)];
            const threatLevels = [2, 3]; // Different length
            const threatScores = [50];
            const ipfsCids = ["QmTest"];

            await expect(
                analysisResults.connect(argus).submitBatchAnalysis(
                    packageIds,
                    threatLevels,
                    threatScores,
                    ipfsCids
                )
            ).to.be.revertedWith("Array length mismatch");
        });
    });
});

