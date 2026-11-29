import { getSettings } from "@/lib/settings";
import { updateGeneralSettings } from "../actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export async function GeneralSection() {
  const s = await getSettings();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Paramètres généraux</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={updateGeneralSettings} className="space-y-4 max-w-2xl">
          <div className="space-y-1">
            <Label htmlFor="siteName">Nom du site</Label>
            <Input
              id="siteName"
              name="siteName"
              defaultValue={s.siteName}
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="siteShortName">Nom court</Label>
            <Input
              id="siteShortName"
              name="siteShortName"
              defaultValue={s.siteShortName}
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="siteDescription">Description (SEO)</Label>
            <textarea
              id="siteDescription"
              name="siteDescription"
              defaultValue={s.siteDescription ?? ""}
              className="w-full rounded-md border px-3 py-2 text-sm min-h-20 bg-background"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Logo actuel</Label>
              {s.logoUrl ? (
                <img
                  src={s.logoUrl}
                  alt="Logo"
                  className="h-16 w-16 rounded-lg border object-contain"
                />
              ) : (
                <p className="text-xs text-muted-foreground">Aucun logo</p>
              )}
              <Input
                name="logo"
                type="file"
                accept="image/*"
                className="text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label>Favicon actuel</Label>
              {s.faviconUrl ? (
                <img
                  src={s.faviconUrl}
                  alt="Favicon"
                  className="h-16 w-16 rounded-lg border object-contain"
                />
              ) : (
                <p className="text-xs text-muted-foreground">Aucun favicon</p>
              )}
              <Input
                name="favicon"
                type="file"
                accept="image/*,.ico"
                className="text-xs"
              />
            </div>
          </div>

          <Button type="submit">Enregistrer</Button>
        </form>
      </CardContent>
    </Card>
  );
}