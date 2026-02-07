import { expect } from "chai";
import { ethers } from "hardhat";
import { GovernanceMultisig } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("GovernanceMultisig", function () {
    let multisig: GovernanceMultisig;
    let signers: SignerWithAddress[];
    let multisigSigners: string[];

    beforeEach(async function () {
        signers = await ethers.getSigners();
        multisigSigners = signers.slice(0, 5).map(s => s.address);

        const GovernanceMultisig = await ethers.getContractFactory("GovernanceMultisig");
        multisig = await GovernanceMultisig.deploy(multisigSigners);
        await multisig.waitForDeployment();
    });

    describe("Transaction Submission", function () {
        it("Should submit a transaction", async function () {
            const to = signers[5].address;
            const value = ethers.parseEther("1");
            const data = "0x";

            await expect(
                multisig.connect(signers[0]).submitTransaction(to, value, data)
            ).to.emit(multisig, "TransactionSubmitted");
        });

        it("Should reject submission from non-signer", async function () {
            const to = signers[5].address;
            const value = ethers.parseEther("1");
            const data = "0x";

            await expect(
                multisig.connect(signers[6]).submitTransaction(to, value, data)
            ).to.be.revertedWith("Not a signer");
        });
    });

    describe("Transaction Confirmation", function () {
        it("Should confirm a transaction", async function () {
            const to = signers[5].address;
            const value = 0;
            const data = "0x";

            await multisig.connect(signers[0]).submitTransaction(to, value, data);

            await expect(
                multisig.connect(signers[1]).confirmTransaction(0)
            ).to.emit(multisig, "TransactionConfirmed");
        });

        it("Should reject duplicate confirmation", async function () {
            const to = signers[5].address;
            const value = 0;
            const data = "0x";

            await multisig.connect(signers[0]).submitTransaction(to, value, data);
            await multisig.connect(signers[0]).confirmTransaction(0);

            await expect(
                multisig.connect(signers[0]).confirmTransaction(0)
            ).to.be.revertedWith("Transaction already confirmed");
        });
    });

    describe("Transaction Execution", function () {
        it("Should execute transaction with 3 confirmations", async function () {
            const to = signers[5].address;
            const value = 0;
            const data = "0x";

            await multisig.connect(signers[0]).submitTransaction(to, value, data);

            // Get 3 confirmations
            await multisig.connect(signers[0]).confirmTransaction(0);
            await multisig.connect(signers[1]).confirmTransaction(0);
            await multisig.connect(signers[2]).confirmTransaction(0);

            await expect(
                multisig.connect(signers[0]).executeTransaction(0)
            ).to.emit(multisig, "TransactionExecuted");
        });

        it("Should reject execution with insufficient confirmations", async function () {
            const to = signers[5].address;
            const value = 0;
            const data = "0x";

            await multisig.connect(signers[0]).submitTransaction(to, value, data);
            await multisig.connect(signers[0]).confirmTransaction(0);

            await expect(
                multisig.connect(signers[0]).executeTransaction(0)
            ).to.be.revertedWith("Insufficient confirmations");
        });
    });
});
