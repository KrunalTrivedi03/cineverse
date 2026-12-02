import { LogOut } from "lucide-react";
import Dialog from "./Dialog";

export default function LogoutDialog({ onCancel, onConfirm }) {
  return (
    <Dialog label="Log out" onDismiss={onCancel} maxWidth="24rem">
      <div className="p-5 text-center">
        <span className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-red-50 text-red-700">
          <LogOut size={22} aria-hidden="true" />
        </span>
        <h2 className="text-lg font-bold">Log out?</h2>
        <p className="mt-1 text-sm text-gray-500">You will need to sign in again to book tickets or see your watchlist.</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" data-dialog-autofocus onClick={onCancel} className="min-h-11 rounded-xl border border-gray-200 text-sm font-semibold">Stay</button>
          <button type="button" onClick={onConfirm} className="min-h-11 rounded-xl bg-red-700 text-sm font-semibold text-white">Log out</button>
        </div>
      </div>
    </Dialog>
  );
}
