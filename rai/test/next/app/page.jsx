import { Badge, Logo } from "@glitchednexus/rai";
import Workspace from "./workspace";
export default function Home() {
  return (
    <main className="bg-rai-surface">
      <Logo label="Rai" />
      <Badge>Connected</Badge>
      <Workspace />
    </main>
  );
}
