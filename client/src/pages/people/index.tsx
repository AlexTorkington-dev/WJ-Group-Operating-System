import { PageHeader } from "@/components/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, GraduationCap, ExternalLink, Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useEffect, useRef, useState } from "react";

const COMPLYSURE_URL = "https://comply-sure.replit.app";

interface ComplySureTokenResponse {
  token: string;
}

export default function PeopleSafetyDashboard() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [tokenSent, setTokenSent] = useState(false);
  const [ssoStatus, setSsoStatus] = useState<string>('pending');

  // Listen for messages from ComplySure iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Only accept messages from ComplySure
      if (event.origin !== COMPLYSURE_URL.replace(/\/$/, '')) {
        return;
      }
      console.log('Received message from ComplySure:', event.data);
      
      // Handle various response types
      if (event.data?.type === 'READY' || event.data?.type === 'ready') {
        console.log('ComplySure signaled READY, sending token...');
        setSsoStatus('ready');
      } else if (event.data?.type === 'AUTH_SUCCESS' || event.data?.type === 'auth-success') {
        console.log('ComplySure SSO authentication successful!');
        setSsoStatus('authenticated');
      } else if (event.data?.type === 'AUTH_FAILED' || event.data?.type === 'auth-failed') {
        console.error('ComplySure SSO authentication failed:', event.data?.message || event.data?.payload);
        setSsoStatus('failed');
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Fetch JWT token for ComplySure SSO authentication
  const { data: tokenData, isLoading: tokenLoading, error: tokenError, refetch, isFetching } = useQuery<ComplySureTokenResponse>({
    queryKey: ['/api/auth/complysure-token'],
    queryFn: async () => {
      console.log('Fetching ComplySure SSO token from API...');
      const response = await fetch('/api/auth/complysure-token', {
        credentials: 'include',
      });
      console.log('ComplySure API response status:', response.status);
      if (!response.ok) {
        const text = await response.text();
        console.error('ComplySure API error:', text);
        throw new Error(`${response.status}: ${text}`);
      }
      const data = await response.json();
      console.log('ComplySure SSO token received:', data.token ? 'yes' : 'no');
      return data;
    },
    refetchInterval: 55 * 60 * 1000,
    staleTime: 0,
    gcTime: 0,
    retry: 2,
    refetchOnMount: 'always',
  });

  // Force refetch when component mounts
  useEffect(() => {
    console.log('PeopleSafetyDashboard mounted, triggering refetch...');
    refetch();
  }, [refetch]);

  // Send SSO token to ComplySure iframe via postMessage
  // Send multiple times with delays to ensure the iframe is ready
  useEffect(() => {
    if (iframeLoaded && tokenData?.token && iframeRef.current && !tokenSent) {
      const sendToken = () => {
        if (iframeRef.current?.contentWindow) {
          console.log('Sending SSO token via postMessage to ComplySure...', { type: 'COMPLYSURE_SSO' });
          iframeRef.current.contentWindow.postMessage({
            type: 'COMPLYSURE_SSO',
            token: tokenData.token
          }, COMPLYSURE_URL);
        }
      };

      // Send immediately
      sendToken();
      
      // Send again after delays to ensure iframe is ready
      const timers = [
        setTimeout(sendToken, 500),
        setTimeout(sendToken, 1000),
        setTimeout(sendToken, 2000),
        setTimeout(() => {
          sendToken();
          setTokenSent(true);
        }, 3000),
      ];

      return () => timers.forEach(t => clearTimeout(t));
    }
  }, [iframeLoaded, tokenData?.token, tokenSent]);

  // Handle iframe load event
  const handleIframeLoad = () => {
    console.log('ComplySure iframe loaded');
    setIframeLoaded(true);
  };

  // Determine if we're currently loading
  const isCurrentlyLoading = tokenLoading || isFetching;

  return (
    <div className="flex flex-col h-full" data-testid="people-safety-dashboard">
      <div className="flex-shrink-0">
        <PageHeader
          title="People & Safety"
          description="HR, training records, health & safety compliance"
          icon={<Shield className="h-5 w-5 text-primary" />}
          testId="people-safety-page-header"
          actions={
            <div className="flex gap-2">
              <Link href="/people/training-matrix">
                <Button variant="outline" size="sm" data-testid="button-training-matrix">
                  <GraduationCap className="h-4 w-4 mr-2" />
                  Training Matrix
                </Button>
              </Link>
              <a 
                href={COMPLYSURE_URL} 
                target="_blank" 
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="sm" data-testid="button-open-fullscreen">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open Full Screen
                </Button>
              </a>
            </div>
          }
        />
      </div>

      <Tabs defaultValue="complysure" className="flex-1 flex flex-col mt-4">
        <TabsList className="w-fit" data-testid="people-safety-tabs">
          <TabsTrigger value="complysure" data-testid="tab-complysure">
            <Shield className="h-4 w-4 mr-2" />
            ComplySure Platform
          </TabsTrigger>
          <TabsTrigger value="training" data-testid="tab-training">
            <GraduationCap className="h-4 w-4 mr-2" />
            Training Overview
          </TabsTrigger>
        </TabsList>

        <TabsContent value="complysure" className="flex-1 mt-4" data-testid="tab-content-complysure">
          <div className="w-full h-full min-h-[600px] rounded-lg border bg-card overflow-hidden">
            {isCurrentlyLoading ? (
              <div className="w-full h-full min-h-[600px] flex flex-col items-center justify-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Authenticating with ComplySure...</p>
              </div>
            ) : tokenError ? (
              <div className="w-full h-full min-h-[600px] flex items-center justify-center p-8">
                <Alert variant="destructive" className="max-w-md">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Authentication Error</AlertTitle>
                  <AlertDescription className="mt-2">
                    <p className="mb-3">Failed to authenticate with ComplySure: {tokenError instanceof Error ? tokenError.message : 'Unknown error'}</p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => refetch()}
                      data-testid="button-retry-token"
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Retry
                    </Button>
                  </AlertDescription>
                </Alert>
              </div>
            ) : !tokenData?.token ? (
              <div className="w-full h-full min-h-[600px] flex items-center justify-center p-8">
                <Alert className="max-w-md">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Session Not Ready</AlertTitle>
                  <AlertDescription className="mt-2">
                    <p className="mb-3">Unable to establish session with ComplySure. Please try again.</p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => refetch()}
                      data-testid="button-retry-token-2"
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Retry
                    </Button>
                  </AlertDescription>
                </Alert>
              </div>
            ) : (
              <iframe
                ref={iframeRef}
                src={COMPLYSURE_URL}
                title="ComplySure - HR & Health & Safety Platform"
                className="w-full h-full min-h-[600px]"
                style={{ border: 'none' }}
                allow="clipboard-read; clipboard-write"
                onLoad={handleIframeLoad}
                data-testid="iframe-complysure"
              />
            )}
          </div>
        </TabsContent>

        <TabsContent value="training" className="flex-1 mt-4" data-testid="tab-content-training">
          <div className="rounded-lg border bg-card p-8">
            <div className="flex flex-col items-center justify-center text-center">
              <GraduationCap className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-1">Training Management</h3>
              <p className="text-muted-foreground max-w-md mb-4">
                View and manage employee training records, certifications, and compliance across all departments.
              </p>
              <Link href="/people/training-matrix">
                <Button data-testid="button-view-training-matrix">
                  <GraduationCap className="h-4 w-4 mr-2" />
                  View Training Matrix
                </Button>
              </Link>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
