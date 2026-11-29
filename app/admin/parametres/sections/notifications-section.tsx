import { getSettings } from "@/lib/settings";
import { updateNotificationSettings } from "../actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Mail } from "lucide-react";

export async function NotificationsSection() {
  const s = await getSettings();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5 text-primary" />
          Notifications email
        </CardTitle>
        <CardDescription>
          Envoi automatique d'emails à tous les utilisateurs lors de la
          publication d'un article ou d'un projet.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={updateNotificationSettings} className="space-y-4 max-w-2xl">
          <label className="flex items-start gap-3 rounded-lg border p-4 cursor-pointer hover:bg-accent/30 transition">
            <input
              type="checkbox"
              name="bulkEmailsEnabled"
              defaultChecked={s.bulkEmailsEnabled}
              className="mt-1 h-4 w-4"
            />
            <div>
              <p className="text-sm font-medium">
                Activer les notifications email en masse
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Si désactivé, aucun email ne sera envoyé automatiquement aux
                utilisateurs. Les emails transactionnels (vérification,
                bienvenue) ne sont pas affectés.
              </p>
            </div>
          </label>

          <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
            💡 <strong>Note technique :</strong> cette option contrôle
            également la variable d'environnement{" "}
            <code className="rounded bg-background px-1">NOTIFY_BULK_EMAILS</code>{" "}
            si elle existe. Les deux doivent être activés pour que les emails
            partent.
          </div>

          <Button type="submit">Enregistrer</Button>
        </form>
      </CardContent>
    </Card>
  );
}