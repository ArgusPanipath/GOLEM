#!/bin/bash

# GOLEM Key Generation Script
# This script uses Foundry's 'cast wallet new' to generate encrypted JSON keystores

set -e

echo "============================================"
echo "GOLEM Keystore Generation"
echo "============================================"
echo ""

# Create secrets directory if it doesn't exist
mkdir -p ./secrets

# Function to generate a keystore
generate_keystore() {
    local name=$1
    local filename="./secrets/${name}.json"
    
    if [ -f "$filename" ]; then
        echo "⚠️  Keystore $filename already exists. Skipping to prevent overwrite."
        echo "   If you want to regenerate, please delete the existing file first."
        echo ""
        return
    fi
    
    echo "🔐 Generating keystore for: $name"
    echo "   You will be prompted to enter a password."
    echo "   IMPORTANT: Remember this password! Store it in your .env file as DECRYPT_PWD"
    echo ""
    
    # Generate the keystore using cast wallet new
    # The output will be saved to the specified file
    cast wallet new "$filename"
    
    if [ -f "$filename" ]; then
        echo "✅ Keystore created: $filename"
        
        # Extract and display the address
        # Note: cast wallet new outputs the address, but we can also extract it from the JSON
        echo "   Address: $(cast wallet address --keystore "$filename" 2>/dev/null || echo 'Run: cast wallet address --keystore $filename')"
    else
        echo "❌ Failed to create keystore: $filename"
    fi
    
    echo ""
}

# Generate the three required keystores
echo "Generating 3 keystores: Deployer, Cerberus, Argus"
echo "Please use the SAME password for all three to simplify management."
echo ""

generate_keystore "deployer"
generate_keystore "cerberus"
generate_keystore "argus"

echo "============================================"
echo "✅ Keystore Generation Complete"
echo "============================================"
echo ""
echo "Next steps:"
echo "1. Copy .env.example to .env"
echo "2. Add your password to DECRYPT_PWD in .env"
echo "3. NEVER commit the .env file or secrets/ directory"
echo ""
echo "To view addresses later:"
echo "  cast wallet address --keystore ./secrets/deployer.json"
echo "  cast wallet address --keystore ./secrets/cerberus.json"
echo "  cast wallet address --keystore ./secrets/argus.json"
echo ""
