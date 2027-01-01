import { runCrossDomainCycle, inspectCrossDomainCycle } from '../src/cross-domain-cycle.mjs';
const [action,...args]=process.argv.slice(2);
try{
 if(action==='inspect'&&args.length===1)console.log(JSON.stringify(await inspectCrossDomainCycle(args[0]),null,2));
 else if(action==='run'&&args.length===3&&args[2]==='--authorize-local')console.log(JSON.stringify(await runCrossDomainCycle({cinemaRepo:args[0],outputDir:args[1],authorized:true}),null,2));
 else throw Error('Usage: node bin/nexus-cycle.mjs run <trusted CinemaSwarm checkout> <new output dir> --authorize-local | inspect <existing output dir>');
}catch(error){console.error(error.message);process.exitCode=1;}
