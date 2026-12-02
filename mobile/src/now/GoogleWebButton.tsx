export type GoogleButtonProps = {
  clientId: string;
  onCredential: (token: string) => void;
  onError: (message: string) => void;
};

// Native sign-in is presented by the Google SDK from the account screen.
export default function GoogleWebButton(_props: GoogleButtonProps) {
  return null;
}
