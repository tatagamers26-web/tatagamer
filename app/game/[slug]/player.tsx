"use client";

import { GameContainer, type GameContainerProps } from "@/components/GameContainer";

export { GameContainer };

export function Player(props: GameContainerProps) {
  return <GameContainer {...props} />;
}

export default Player;
