import FormularioLogin from "./FormularioLogin";
import estilos from "./login.module.css";

export const metadata = { title: "Entrar · Agenda de plantão" };

export default function PaginaLogin() {
  return (
    <main className={estilos.pagina}>
      <div className={estilos.cartao}>
        <h1>Agenda de plantão</h1>
        <p className={estilos.subtitulo}>Entre com o seu usuário e a sua senha.</p>
        <FormularioLogin />
      </div>
    </main>
  );
}
