import React from "react";
import { Composition } from "remotion";
import { Acok } from "./Acok";
import { FPS, TOTAL_FRAMES } from "./persimpangan/shots";

export const Root: React.FC = () => (
  <Composition id="AcoSepatuDiskon" component={Acok} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1080} height={1920} />
);
