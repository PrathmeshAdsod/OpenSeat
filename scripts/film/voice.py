"""Render natural English narration with a local Kokoro ONNX voice. Model files stay outside the repo."""
import argparse, json
from pathlib import Path
import numpy as np
import soundfile as sf
import onnxruntime as ort
from kokoro_onnx import Kokoro
parser=argparse.ArgumentParser()
parser.add_argument("--models",type=Path,required=True)
args=parser.parse_args()
out=Path(".work/film/audio")
out.mkdir(parents=True,exist_ok=True)
opts=ort.SessionOptions()
opts.intra_op_num_threads=4
opts.inter_op_num_threads=1
engine=Kokoro.from_session(ort.InferenceSession(str(args.models/"kokoro-v1.0.onnx"),opts,providers=["CPUExecutionProvider"]),str(args.models/"voices-v1.0.bin"))
story=json.loads(Path(__file__).with_name("story.json").read_text("utf8"))
for scene in story:
    parts=[np.zeros(4500,np.float32)]
    line_times=[]
    for line in scene["lines"]:
        spoken=line.replace("OpenSeat","Open Seat").replace("Gemini Nano","Gemini Nano")
        samples,sr=engine.create(spoken,voice="af_heart",speed=1.01,lang="en-us")
        indices=np.flatnonzero(np.abs(samples)>0.012)
        if len(indices): samples=samples[max(0,indices[0]-1100):min(len(samples),indices[-1]+2100)]
        start=sum(len(p) for p in parts)/sr
        line_times.append([round(start,3),round(start+len(samples)/sr,3),line])
        parts.extend([samples,np.zeros(6600,np.float32)])
    parts.append(np.zeros(5000,np.float32))
    audio=np.concatenate(parts)
    scene["duration"]=round(len(audio)/sr,3)
    scene["captions"]=line_times
    sf.write(out/(scene["key"]+".wav"),audio,sr)
    print(scene["key"],scene["duration"],flush=True)
(out/"timing.json").write_text(json.dumps(story,indent=2),encoding="utf8")

