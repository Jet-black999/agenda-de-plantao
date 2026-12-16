import { redirect } from "next/navigation";

// A tela principal é a escala do mês. Quem não está logado é levado de lá
// para o /login.
export default function Inicio() {
  redirect("/escala");
}
