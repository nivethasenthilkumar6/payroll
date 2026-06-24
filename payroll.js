require("dotenv").config();

const { ethers } = require("ethers");
const Safe = require("@safe-global/protocol-kit").default;
const SafeApiKit = require("@safe-global/api-kit").default;

async function main() {
  const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);

  const hrSigner = new ethers.Wallet(
    process.env.HR_PRIVATE_KEY,
    provider
  );

  const cfoSigner = new ethers.Wallet(
    process.env.CFO_PRIVATE_KEY,
    provider
  );

  const ceoSigner = new ethers.Wallet(
    process.env.CEO_PRIVATE_KEY,
    provider
  );

  const safeAddress = process.env.SAFE_ADDRESS;


  const safeService = new SafeApiKit({
  chainId: BigInt(11155111),
  txServiceUrl: process.env.SAFE_TX_SERVICE_URL
});


  const hrSafe = await Safe.init({
    provider: process.env.RPC_URL,
    signer: process.env.HR_PRIVATE_KEY,
    safeAddress
  });

  const txData = {
    to: process.env.EMPLOYEE_ADDRESS,
    value: ethers.parseEther("0.001").toString(),
    data: "0x"
  };

  const safeTransaction = await hrSafe.createTransaction({
    transactions: [txData]
  });

  const safeTxHash = await hrSafe.getTransactionHash(
    safeTransaction
  );

  const hrSignature = await hrSafe.signHash(safeTxHash);

  await safeService.proposeTransaction({
    safeAddress,
    safeTransactionData: safeTransaction.data,
    safeTxHash,
    senderAddress: await hrSigner.getAddress(),
    senderSignature: hrSignature.data
  });

  console.log("✅ Payroll proposed by HR");


  const cfoSafe = await Safe.init({
    provider: process.env.RPC_URL,
    signer: process.env.CFO_PRIVATE_KEY,
    safeAddress
  });

  const cfoSignature = await cfoSafe.signHash(
    safeTxHash
  );

  await safeService.confirmTransaction(
    safeTxHash,
    cfoSignature.data
  );

  console.log("✅ Approved by CFO");

  const ceoSafe = await Safe.init({
    provider: process.env.RPC_URL,
    signer: process.env.CEO_PRIVATE_KEY,
    safeAddress
  });

  const ceoSignature = await ceoSafe.signHash(
    safeTxHash
  );

  await safeService.confirmTransaction(
    safeTxHash,
    ceoSignature.data
  );

  console.log("✅ Approved by CEO");


  const pendingTx =
    await safeService.getTransaction(
      safeTxHash
    );


  const executedTx =
    await hrSafe.executeTransaction(
      pendingTx
    );

  const receipt =
    await executedTx.transactionResponse.wait();

  console.log("✅ Payroll Executed");
  console.log("Blockchain Tx Hash:", receipt.transactionHash);
}

main().catch((error) => {
  console.error(error);
});