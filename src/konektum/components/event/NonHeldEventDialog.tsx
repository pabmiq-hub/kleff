import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/konektum/ui/alert-dialog";
import { Button } from "@/konektum/ui/button";

export default function NonHeldEventDialog({ open, onOpenChange, onConfirm, busy }: {
  open: boolean; onOpenChange: (value: boolean) => void; onConfirm: () => void; busy: boolean;
}) {
  return <AlertDialog open={open} onOpenChange={(value) => { if (!busy) onOpenChange(value); }}>
    <AlertDialogContent className="mx-0 w-[calc(100%_-_2rem)] sm:w-full">
      <AlertDialogHeader>
        <AlertDialogTitle>¿Marcar el evento como no celebrado?</AlertDialogTitle>
        <AlertDialogDescription>
          Se conservarán el evento y sus inscripciones en «Pasados», pero desaparecerá de «Próximos» y de los eventos activos. No se enviarán correos ni se marcará a nadie como no presentado. No aparecerá en Mi cuenta ni afectará al historial de los participantes.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
        <Button onClick={onConfirm} disabled={busy}>{busy ? "Cerrando sin notificar…" : "Confirmar cierre sin notificar"}</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}