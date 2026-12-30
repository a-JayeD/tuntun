import { useEffect, useRef } from "react";
import { View } from "react-native";
import { Skia, SkiaPictureView } from "@shopify/react-native-skia";
export default function Index() {
  const ref = useRef<any>(null);
  useEffect(() => {
    let raf = 0; const rec = Skia.PictureRecorder(); const p = Skia.Paint(); p.setColor(Skia.Color("orange"));
    const loop = (t: number) => { const c = rec.beginRecording(Skia.XYWHRect(0,0,800,600)); c.drawColor(Skia.Color("#0b1622")); c.drawCircle(200+Math.sin(t/500)*100, 200, 60, p); const pic = rec.finishRecordingAsPicture(); 
      ref.current?.setPicture(pic); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, []);
  return <View style={{ flex: 1 }}><SkiaPictureView ref={ref} style={{ width: 800, height: 600 }} /></View>;
}
