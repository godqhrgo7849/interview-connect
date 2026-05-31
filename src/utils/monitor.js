const os = require('os');
const monitor = () => {
  const uptime = os.uptime();
  const totalMem = (os.totalmem() / 1024 / 1024 / 1024).toFixed(2);
  const freeMem = (os.freemem() / 1024 / 1024 / 1024).toFixed(2);
  const usedMem = (totalMem - freeMem).toFixed(2);
  console.log(`[Monitor] Memory: ${usedMem}GB / ${totalMem}GB | Uptime: ${Math.floor(uptime/3600)}h`);
};
setInterval(monitor, 60000);
module.exports = monitor;
