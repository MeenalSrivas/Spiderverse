import dns from "node:dns";
import dnsPromises from "node:dns/promises";

// Use Google's public DNS
dns.setServers(["8.8.8.8", "8.8.4.4"]);

try {
    const records = await dnsPromises.resolveSrv(
        "_mongodb._tcp.cluster0.b14w78y.mongodb.net"
    );

    console.log("DNS working!");
    console.log(records);
} catch (error) {
    console.log("DNS failed!");
    console.log("Error:", error.code);
    console.log(error.message);
}