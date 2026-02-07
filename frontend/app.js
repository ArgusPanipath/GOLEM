// Basic App Logic
let provider;
let signer;
let registryContract;
let resultsContract;

const REGISTRY_ADDR = ContractAddresses.packageRegistry;
const RESULTS_ADDR = ContractAddresses.analysisResults;

function logToScreen(msg, type = 'info') {
    const consoleDiv = document.getElementById("debug-console");
    if (consoleDiv) {
        consoleDiv.style.display = "block";
        const color = type === 'error' ? '#ff5555' : '#00ff00';
        consoleDiv.innerHTML += `<div style="color: ${color}; border-bottom: 1px solid #333;">> ${msg}</div>`;
        // Auto-scroll
        consoleDiv.scrollTop = consoleDiv.scrollHeight;
    }
    // Only log to real console if it's not recursive
    // console.log(msg); 
}

// Override console safely
const originalLog = console.log;
const originalError = console.error;
// Prevent infinite loops if logToScreen calls console.log
console.log = (...args) => { originalLog(...args); try { logToScreen(args.join(' ')); } catch(e){} };
console.error = (...args) => { originalError(...args); try { logToScreen(args.join(' '), 'error'); } catch(e){} };

window.onerror = function(message, source, lineno, colno, error) {
    logToScreen(`Global Error: ${message} at ${lineno}:${colno}`, 'error');
    return true; // Prevent default handler
};

document.addEventListener("DOMContentLoaded", () => {
    try {
        logToScreen("DOM Loaded. Initializing App...");
        logToScreen(`User Agent: ${navigator.userAgent}`);
        
        let ethersLib;

        // Check Ethers
        if (typeof window.ethers !== 'undefined') {
            ethersLib = window.ethers;
            logToScreen(`Found window.ethers v${ethersLib.version}`);
        } else if (typeof ethers !== 'undefined') {
            window.ethers = ethers;
            ethersLib = ethers;
            logToScreen(`Found global ethers v${ethersLib.version}`);
        } else {
            logToScreen("CRITICAL: Ethers.js library NOT loaded.", 'error');
            logToScreen("Please check your internet connection or the CDN link.", 'error');
            return;
        }

        // Check MetaMask
        if (typeof window.ethereum === 'undefined') {
             logToScreen("MetaMask (window.ethereum) NOT found.", 'error');
             document.getElementById("walletAddress").innerText = "MetaMask not installed";
        } else {
            logToScreen("MetaMask detected.");
        }

        // Event Listeners
        const btnConnect = document.getElementById("connectWallet");
        const btnRegister = document.getElementById("btnRegister");
        const btnSubmit = document.getElementById("btnSubmitAnalysis");
        const btnLookup = document.getElementById("btnLookup");

        if(btnConnect) btnConnect.addEventListener("click", connectWallet);
        if(btnRegister) btnRegister.addEventListener("click", registerPackage);
        if(btnSubmit) btnSubmit.addEventListener("click", submitAnalysis);
        if(btnLookup) btnLookup.addEventListener("click", lookupAnalysis);

        logToScreen("Event listeners attached.");
    } catch (e) {
        logToScreen(`Init Error: ${e.message}`, 'error');
    }
});

const AMOY_CHAIN_ID = "0x13882"; // 80002
const AMOY_RPC = "https://rpc-amoy.polygon.technology";

// Gas Config for Amoy (High minimums)
const GAS_OVERRIDES = {
    // 30 Gwei Priority Fee (Network requires >25)
    maxPriorityFeePerGas: 30000000000n, 
    // 50 Gwei Max Fee (Buffer for base fee)
    maxFeePerGas: 50000000000n 
};

// Connect Wallet
async function connectWallet() {
    logToScreen("Connect Wallet Clicked");
    
    if (!window.ethereum) {
        alert("Please install MetaMask!");
        return;
    }

    const connectBtn = document.getElementById("connectWallet");
    connectBtn.innerText = "Connecting...";
    connectBtn.disabled = true;

    try {
        // Force Switch to Amoy
        try {
            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: AMOY_CHAIN_ID }],
            });
            logToScreen("Switched to Polygon Amoy");
        } catch (switchError) {
            // This error code indicates that the chain has not been added to MetaMask.
            if (switchError.code === 4902) {
                logToScreen("Adding Amoy network...");
                await window.ethereum.request({
                    method: 'wallet_addEthereumChain',
                    params: [
                        {
                            chainId: AMOY_CHAIN_ID,
                            chainName: 'Polygon Amoy Testnet',
                            nativeCurrency: {
                                name: 'MATIC',
                                symbol: 'MATIC', // This fixes the "ETH" display issue
                                decimals: 18
                            },
                            rpcUrls: [AMOY_RPC],
                            blockExplorerUrls: ['https://amoy.polygonscan.com/']
                        },
                    ],
                });
            } else {
                throw switchError;
            }
        }

        // Initialize Provider
        // Use window.ethers to be explicit
        provider = new window.ethers.BrowserProvider(window.ethereum);
        
        // Request account access
        signer = await provider.getSigner();
        const address = await signer.getAddress();

        logToScreen(`Wallet Connected: ${address}`);

        document.getElementById("walletAddress").innerText = `Connected: ${address.substring(0, 6)}...${address.substring(38)}`;
        connectBtn.innerText = "Connected";
        
        // Init Contracts
        registryContract = new window.ethers.Contract(REGISTRY_ADDR, PackageRegistryABI, signer);
        resultsContract = new window.ethers.Contract(RESULTS_ADDR, AnalysisResultsABI, signer);

        logToScreen("Contracts Initialized on Amoy");

    } catch (error) {
        console.error("Connection Failed:", error);
        logToScreen(`Connection Failed: ${error.message}`, 'error');
        alert("Failed to connect wallet: " + (error.reason || error.message));
        connectBtn.innerText = "Connect Wallet";
        connectBtn.disabled = false;
    }
}

// Register Package
async function registerPackage() {
    if (!registryContract) return alert("Connect Wallet first!");

    const name = document.getElementById("regName").value;
    const version = document.getElementById("regVersion").value;
    const merkle = document.getElementById("regMerkle").value;
    const statusDiv = document.getElementById("regStatus");

    if (!name || !version) return alert("Please fill in name and version");

    statusDiv.innerText = "⏳ Confirming transaction in wallet...";

    try {
        logToScreen("Sending Register transaction with 30 Gwei Priority Fee...");
        const tx = await registryContract.registerPackage(name, version, merkle, GAS_OVERRIDES);
        console.log("Tx Sent:", tx.hash);
        statusDiv.innerHTML = `🚀 Transaction Sent! <a href="https://amoy.polygonscan.com/tx/${tx.hash}" target="_blank">View on Polygonscan</a>`;
        
        const receipt = await tx.wait();
        console.log("Tx Mined:", receipt);
        
        // Find PackageRegistered event to get ID
        const event = receipt.logs.find(log => {
            try { return registryContract.interface.parseLog(log).name === "PackageRegistered"; }
            catch (e) { return false; }
        });

        if (event) {
            const parsed = registryContract.interface.parseLog(event);
            const pkgId = parsed.args[0]; // packageId is first arg
            statusDiv.innerHTML += `<br>✅ <strong>Success!</strong> Package ID: <br><code>${pkgId}</code>`;
            
            // Auto-fill next step
            document.getElementById("anaPackageId").value = pkgId;
            document.getElementById("viewPackageId").value = pkgId;
        }

    } catch (error) {
        console.error("Registration Error:", error);
        logToScreen(`Registration Error: ${error.message}`, 'error');
        statusDiv.innerText = "❌ Error: " + (error.reason || error.message);
    }
}

// Submit Analysis
async function submitAnalysis() {
    if (!resultsContract) return alert("Connect Wallet first!");

    const pkgId = document.getElementById("anaPackageId").value;
    const level = document.getElementById("anaLevel").value;
    const score = document.getElementById("anaScore").value;
    const cid = document.getElementById("anaCid").value;
    const statusDiv = document.getElementById("anaStatus");

    if (!pkgId) return alert("Enter a Package ID");

    statusDiv.innerText = "⏳ Confirming transaction in wallet...";

    try {
        logToScreen("Sending Submit Analysis transaction with 30 Gwei Priority Fee...");
        const tx = await resultsContract.submitAnalysis(pkgId, level, score, cid, GAS_OVERRIDES);
        console.log("Tx Sent:", tx.hash);
        statusDiv.innerHTML = `🚀 Transaction Sent! <a href="https://amoy.polygonscan.com/tx/${tx.hash}" target="_blank">View on Polygonscan</a>`;
        
        await tx.wait();
        console.log("Tx Mined");
        statusDiv.innerHTML += `<br>✅ Analysis Submitted Successfully!`;

    } catch (error) {
        console.error("Submission Error:", error);
        logToScreen(`Submission Error: ${error.message}`, 'error');
        statusDiv.innerText = "❌ Error: " + (error.reason || error.message);
    }
}

// Lookup Analysis
async function lookupAnalysis() {
    if (!resultsContract) return alert("Connect Wallet first!");

    const pkgId = document.getElementById("viewPackageId").value;
    const display = document.getElementById("resultDisplay");
    
    if (!pkgId) return alert("Enter a Package ID");

    console.log("Looking up package:", pkgId);

    try {
        const result = await resultsContract.getLatestAnalysisForPackage(pkgId);
        console.log("Result:", result);
        
        // Check if exists (result.exists is a boolean)
        if (!result.exists) {
            alert("No analysis found for this package.");
            display.classList.add("hidden");
            return;
        }

        const levels = ["NONE", "LOW", "MEDIUM", "HIGH", "CRITICAL"];

        document.getElementById("resLevel").innerText = levels[result.threatLevel] || result.threatLevel;
        document.getElementById("resScore").innerText = result.threatScore;
        document.getElementById("resIpfs").href = `https://ipfs.io/ipfs/${result.ipfsCid}`;
        document.getElementById("resBy").innerText = result.analyzedBy;
        
        display.classList.remove("hidden");

    } catch (error) {
        console.error("Lookup Error:", error);
        // Specialized error message for "Not Found" if contract throws instead of returning empty
        if (error.message.includes("No analysis found")) {
             alert("No analysis found for this package ID.");
        } else {
             alert("Error fetching data: " + (error.reason || error.message));
        }
    }
}
