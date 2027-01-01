"""Local, silent explainer take generator; assembly is CinemaSwarm's real engine."""
import json
import subprocess
import sys
from pathlib import Path

def main():
    repo, run = map(lambda s: Path(s).resolve(), sys.argv[1:])
    sys.path.insert(0, str(repo))
    from production_engine import assemble, sha, verify_media
    from production_pipeline import validate_manifest
    objective = json.loads((run / "objective.json").read_text())
    manifest = json.loads((run / "storyboard.json").read_text())
    validate_manifest(manifest)
    if manifest["duration_ms"] != objective["requirements"]["durationMs"]:
        raise ValueError("Objective duration mismatch")
    font = Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")
    if not font.is_file():
        raise RuntimeError("Install DejaVu Sans for reproducible rendering")
    takes = {}
    for i, shot in enumerate(manifest["shots"]):
        take = run / f"take-{i+1}.mp4"
        # Text files prevent interpolation of content into FFmpeg filter syntax.
        (run/f"title-{i+1}.txt").write_text(shot["title"], encoding="utf-8")
        (run/f"body-{i+1}.txt").write_text(shot["body"], encoding="utf-8")
        colors = ["0x142C48", "0x173D3B", "0x302748"]
        filters = (
            f"drawbox=x=42:y=42:w=636:h=1196:color=0x83D5C5@0.8:t=2,"
            f"drawbox=x=74:y=82:w=90:h=8:color=0xF4C66F:t=fill,"
            f"drawtext=fontfile={font}:text=NEXUS / NOOSPHERE:fontsize=21:fontcolor=0x83D5C5:x=74:y=115,"
            f"drawbox=x=74:y=290:w=572:h=340:color={colors[i]}:t=fill,"
            f"drawbox=x=74:y=290:w=572:h=340:color=0x83D5C5@0.65:t=2,"
            f"drawtext=fontfile={font}:textfile=title-{i+1}.txt:expansion=none:fontsize=46:fontcolor=white:x=(w-tw)/2:y=410,"
            f"drawtext=fontfile={font}:textfile=body-{i+1}.txt:expansion=none:fontsize=29:line_spacing=12:fontcolor=0xDCE7EF:x=(w-tw)/2:y=735,"
            f"drawtext=fontfile={font}:text=0{i+1} / 03:fontsize=22:fontcolor=0xF4C66F:x=74:y=1155,"
            f"drawbox=x=74:y=1115:w={int(572*(i+1)/3)}:h=5:color=0x83D5C5:t=fill"
        )
        subprocess.run(["ffmpeg","-nostdin","-v","error","-f","lavfi","-i","color=c=0x101A2D:s=720x1280:r=24",
                        "-vf",filters,"-t",str(shot["duration_ms"]/1000),"-an","-c:v","libx264","-pix_fmt","yuv420p","-threads","2",str(take)],cwd=run,check=True)
        verify_media(take,"video",shot["duration_ms"]/1000)
        # Host operator approved TECHNICAL take acceptance for this local pilot only.
        # This is not creator approval of a film, world canon or public release.
        takes[shot["id"]] = {"path":str(take),"sha256":sha(take),"approved":True}
    silent = run/"silence.wav"
    subprocess.run(["ffmpeg","-nostdin","-v","error","-f","lavfi","-i","anullsrc=r=48000:cl=stereo",
                    "-t",str(manifest["duration_ms"]/1000),str(silent)],check=True)
    assets = [{"path":str(run/p),"sha256":sha(run/p)} for p in ("objective.json","world-seed.json","studio-import.json","storyboard.json")]
    output = assemble(manifest["shots"],silent,takes,assets,run/"noosphere.mp4")
    result = {"schema":"nexus.cinema-local-production.v1","takeCount":len(takes),
              "takeHashes":{key:value["sha256"] for key,value in takes.items()},
              "sha256":output["sha256"],"durationSeconds":output["duration"],
              "approvalScope":"LOCAL_TECHNICAL_TAKES_ONLY","releaseApproval":"NOT_REQUESTED",
              "sound":"silence; no music, provider call or paid job"}
    (run/"production.json").write_text(json.dumps(result,indent=2)+"\n")
if __name__ == "__main__":
    main()
