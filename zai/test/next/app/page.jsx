import { Badge, Logo } from "zai";
import Workspace from "./workspace";
export default function Home() {
  return (
    <main className="bg-zai-surface">
      <Logo label="Zai" />
      <Badge>Connected</Badge>
      <Workspace />
    </main>
  );
}
