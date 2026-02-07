// import { ethers } from "hardhat";

// async function main() {
//     // 1. Get one of the "rich" default accounts
//     const [richSigner] = await ethers.getSigners();

//     // 2. Your generated Deployer Address (from your secrets)
//     const myAddress = "0x95B983Eb0e4Cd35147C2b82304d6E3102f57B9b3";

//     console.log(`💸 Sending 100 Fake ETH to ${myAddress}...`);

//     // 3. Send the money
//     const tx = await richSigner.sendTransaction({
//         to: myAddress,
//         value: ethers.parseEther("100.0")
//     });
//     await tx.wait();

//     console.log("✅ Funded! You can now deploy locally.");
// }

// main().catch((error) => {
//     console.error(error);
//     process.exitCode = 1;
// });
import { ethers } from "hardhat";

async function main() {
    // 1. Get one of the "rich" default accounts from Hardhat
    const [richSigner] = await ethers.getSigners();

    // 2. The three addresses you generated with Cast
    const recipients = [
        "0x95B983Eb0e4Cd35147C2b82304d6E3102f57B9b3", // Deployer
        "0x2Ba5a3a795E097A0846aBdE072eF899F4320EbEd", // Cerberus
        "0xF7268fc698094Dbd1d845a99E2A303B6e7F6361f"  // Argus
    ];

    console.log("💸 Distributing Fake ETH to the GOLEM team...");

    for (const address of recipients) {
        const tx = await richSigner.sendTransaction({
            to: address,
            value: ethers.parseEther("100.0") // Send 100 ETH to each
        });
        await tx.wait();
        console.log(`   ✅ Sent 100 ETH to ${address}`);
    }

    console.log("\n✨ Everyone is funded! You can now run the integration test.");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});