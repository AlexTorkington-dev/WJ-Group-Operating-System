import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Copy, CheckCircle2, AlertCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { User } from "@shared/schema";

export default function PasswordResetManager() {
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [resetUrl, setResetUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);

  // Fetch all users
  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  const handleGenerateLink = async () => {
    if (!selectedUserId) {
      setError("Please select a user");
      return;
    }

    setLoading(true);
    setError("");
    setResetUrl("");

    try {
      const response = await apiRequest("POST", "/api/admin/generate-reset-link", {
        userId: selectedUserId,
      });
      const data = await response.json();

      setResetUrl(data.resetUrl);
      setError("");
    } catch (err: any) {
      setError(err.message || "Failed to generate reset link");
      setResetUrl("");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(resetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="container mx-auto p-6 max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Password Reset Link Generator</CardTitle>
          <CardDescription>
            Generate password reset links for users. Since there's no email service configured,
            you'll need to manually share these links with users.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="user-select">Select User</Label>
            <select
              id="user-select"
              data-testid="select-user"
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
            >
              <option value="">-- Select a user --</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.email} {user.firstName && user.lastName ? `(${user.firstName} ${user.lastName})` : ""}
                </option>
              ))}
            </select>
          </div>

          <Button
            onClick={handleGenerateLink}
            disabled={!selectedUserId || loading}
            className="w-full"
            data-testid="button-generate-link"
          >
            {loading ? "Generating..." : "Generate Password Reset Link"}
          </Button>

          {error && (
            <Alert variant="destructive" data-testid="alert-error">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {resetUrl && (
            <div className="space-y-4">
              <Alert data-testid="alert-success">
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>
                  Password reset link generated successfully! The link expires in 1 hour.
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <Label htmlFor="reset-url">Reset Link</Label>
                <div className="flex gap-2">
                  <Input
                    id="reset-url"
                    data-testid="input-reset-url"
                    value={resetUrl}
                    readOnly
                    className="font-mono text-sm"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleCopyLink}
                    data-testid="button-copy-link"
                  >
                    {copied ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Share this link with the user. They can use it to set or reset their password.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
