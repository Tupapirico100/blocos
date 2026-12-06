import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input, cn, useBlocosLocale } from "@blocos/ui";

/* ------------------------------------------------------------------ */
/* Campo de senha com mostrar/ocultar                                   */
/* ------------------------------------------------------------------ */

export interface AuthPasswordInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  invalid?: boolean;
}

/**
 * Campo de senha com um botao de olho: aperta para ver o texto, aperta de
 * novo para ocultar.
 *
 * O botao e um `<button type="button"` (nunca envia o formulario), tem
 * `aria-pressed` e um nome acessivel que diz o que o proximo aperto faz, para
 * o leitor de tela anunciar "Mostrar senha" / "Ocultar senha".
 */
export function AuthPasswordInput({ className, invalid, ...props }: AuthPasswordInputProps) {
  const { t } = useBlocosLocale();
  const [visible, setVisible] = React.useState(false);
  const label = visible
    ? t("auth.password.hide", "Ocultar senha")
    : t("auth.password.show", "Mostrar senha");

  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        invalid={invalid}
        className={cn("pr-11", className)}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-pressed={visible}
        aria-label={label}
        title={label}
        className="absolute right-0 top-0 flex h-10 w-11 items-center justify-center rounded-[var(--r-md)] text-fg-muted transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {visible ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
      </button>
    </div>
  );
}

export default AuthPasswordInput;
