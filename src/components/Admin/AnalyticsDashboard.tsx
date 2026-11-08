import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Group,
  Stack,
  Text,
  Title,
  Alert,
  Center,
  SimpleGrid,
  Badge,
  Paper,
  ActionIcon,
  SegmentedControl,
  Tooltip,
  Select,
  Loader,
  Table,
  ScrollArea,
} from '@/ui';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  IconChartLine,
  IconEye,
  IconInfoCircle,
  IconPhoto,
  IconRefresh,
  IconUsers,
  IconWifi,
} from '@tabler/icons-react';
import type { ApiClient } from '@/services/apiClient';
import {
  type AnalyticsPollingOptions,
  useAnalyticsSummary,
  useCampaignAnalytics,
  useCampaignMediaAnalytics,
} from '@/services/adminQuery';
import { useTabVisibility } from '@mullion/shared-utils';
import { useOnlineStatus } from '@mullion/shared-utils';
import { setMullionDebugDisplayName } from '@/utils/mullionDebug';

interface SelectItem {
  value: string;
  label: string;
}

interface AnalyticsDashboardProps {
  apiClient: ApiClient;
  campaigns: SelectItem[];
  /**
   * P53-A: the all-campaigns summary (totals + top campaigns) is
   * require_system_admin. Editors see only the per-campaign view.
   */
  isSystemAdmin?: boolean;
}

type RangePreset = '7' | '30' | '90';

function getDateRange(preset: RangePreset): { from: string; to: string } {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - parseInt(preset) + 1);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { from: fmt(from), to: fmt(to) };
}

/** Format a Unix-ms timestamp as a locale time string, or '' when zero. */
function formatUpdatedAt(ts: number): string {
  if (ts === 0) return '';
  return new Date(ts).toLocaleTimeString();
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number | null;
  icon: React.ReactNode;
}) {
  return (
    <Paper withBorder padding="md" radius="md">
      <Stack gap="3xs" style={{ marginBottom: 'var(--mullion-spacing-xs)' }}>
        {icon}
        <Text size="sm" tone="muted" weight={500}>
          {label}
        </Text>
      </Stack>
      <Title order={3}>
        {value === null ? '—' : value.toLocaleString()}
      </Title>
    </Paper>
  );
}

setMullionDebugDisplayName(StatCard, 'AdminPanel:StatCard');

export function AnalyticsDashboard({ apiClient, campaigns, isSystemAdmin = false }: AnalyticsDashboardProps) {
  const { t } = useTranslation('mullion');
  const [campaignId, setCampaignId] = useState<string | null>(campaigns[0]?.value ?? null);
  const [preset, setPreset] = useState<RangePreset>('30');
  const dateRange = useMemo(() => getDateRange(preset), [preset]);

  // P34-A: visibility-aware polling
  const isTabVisible = useTabVisibility();
  const isOnline = useOnlineStatus();
  const pollingOptions = useMemo<AnalyticsPollingOptions>(
    () => ({ enabled: isTabVisible && isOnline }),
    [isTabVisible, isOnline],
  );

  const {
    data,
    isLoading,
    error,
    dataUpdatedAt,
    refetch: refetchAnalytics,
  } = useCampaignAnalytics(
    apiClient,
    campaignId,
    dateRange.from,
    dateRange.to,
    pollingOptions,
  );

  const {
    data: summaryData,
    dataUpdatedAt: summaryUpdatedAt,
    refetch: refetchSummary,
  } = useAnalyticsSummary(
    apiClient,
    'all',
    dateRange.from,
    dateRange.to,
    isSystemAdmin,
    pollingOptions,
  );

  const {
    data: mediaData,
    isLoading: mediaLoading,
    dataUpdatedAt: mediaUpdatedAt,
    refetch: refetchMedia,
  } = useCampaignMediaAnalytics(
    apiClient,
    campaignId,
    dateRange.from,
    dateRange.to,
    pollingOptions,
  );

  // Oldest non-zero timestamp = last time all queries were fresh simultaneously
  const lastUpdatedAt = useMemo(() => {
    const times = [dataUpdatedAt, summaryUpdatedAt, mediaUpdatedAt].filter((t) => t > 0);
    return times.length > 0 ? Math.min(...times) : 0;
  }, [dataUpdatedAt, summaryUpdatedAt, mediaUpdatedAt]);

  const handleRefreshAll = useCallback(() => {
    void refetchAnalytics();
    // A manual refetch ignores `enabled`, so only refresh the summary for a
    // system admin (otherwise it would hit the require_system_admin endpoint).
    if (isSystemAdmin) void refetchSummary();
    void refetchMedia();
  }, [refetchAnalytics, refetchSummary, refetchMedia, isSystemAdmin]);

  const chartData = (data?.daily ?? []).map((d) => ({
    date: d.date.slice(5),
    Views: d.views,
    Unique: d.unique,
  }));

  const mediaItems = mediaData?.items ?? [];

  return (
    <Stack gap="md">
      {/* ── Summary strip ─────────────────────────────────────────────────── */}
      {/* P53-A: the "all campaigns" totals are system-admin only; editors see
          only the selected-campaign stats. */}
      <SimpleGrid cols={{ base: 2, sm: isSystemAdmin ? 4 : 2 }} spacing="sm">
        {/* [P81-B] The icons in the muted ink: the label names each number, so a hue was decoration (designer, 2026-11-08). */}
        {isSystemAdmin && (
          <>
            <StatCard
              label={t('admin_analytics_total_views', 'Total Views (all campaigns)')}
              value={summaryData?.totalViews ?? null}
              icon={<IconEye size={18} color="var(--mullion-color-text-muted)" />}
            />
            <StatCard
              label={t('admin_analytics_unique_visitors', 'Unique Visitors (all campaigns)')}
              value={summaryData?.uniqueVisitors ?? null}
              icon={<IconUsers size={18} color="var(--mullion-color-text-muted)" />}
            />
          </>
        )}
        <StatCard
          label={t('admin_analytics_views_sel', 'Views (selected campaign)')}
          value={data?.totalViews ?? null}
          icon={<IconEye size={18} color="var(--mullion-color-text-muted)" />}
        />
        <StatCard
          label={t('admin_analytics_unique_sel', 'Unique (selected campaign)')}
          value={data?.uniqueVisitors ?? null}
          icon={<IconUsers size={18} color="var(--mullion-color-text-muted)" />}
        />
      </SimpleGrid>

      {/* ── Controls ──────────────────────────────────────────────────────── */}
      <Stack gap="xs">
        <Group justify="space-between" align="center">
          <Title order={4} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <IconChartLine size={20} />
            {t('admin_analytics_title', 'Campaign Analytics')}
          </Title>
          {/* P34-A: refresh affordance + freshness indicator */}
          <Group gap="xs" align="center">
            {!isOnline && (
              <Badge tone="danger" variant="filled"
                size="xs"
                icon={<IconWifi size={10} />}
                aria-label={t('admin_analytics_offline_aria', 'Browser is offline — polling paused')}
              >
                {t('admin_analytics_offline', 'Offline')}
              </Badge>
            )}
            {lastUpdatedAt > 0 && (
              <Text size="xs" tone="muted" aria-live="polite">
                {t('admin_analytics_updated', 'Updated {{time}}', { time: formatUpdatedAt(lastUpdatedAt) })}
              </Text>
            )}
            <Tooltip label={t('admin_analytics_refresh', 'Refresh analytics')}>
              <ActionIcon
                variant="subtle"
                size="sm"
                onClick={handleRefreshAll}
                loading={isLoading}
                aria-label={t('admin_analytics_refresh', 'Refresh analytics')}
              >
                <IconRefresh size={14} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
          <Select
            placeholder={t('admin_analytics_select_campaign', 'Select campaign')}
            data={campaigns}
            value={campaignId}
            onChange={setCampaignId}
            size="sm"
            clearable={false}
          />
          <SegmentedControl
            size="sm"
            value={preset}
            onChange={(v) => setPreset(v as RangePreset)}
            data={[
              { label: t('admin_analytics_range_7', 'Last 7d'), value: '7' },
              { label: t('admin_analytics_range_30', 'Last 30d'), value: '30' },
              { label: t('admin_analytics_range_90', 'Last 90d'), value: '90' },
            ]}
          />
        </SimpleGrid>
      </Stack>

      {!campaignId && (
        <Alert icon={<IconInfoCircle size={16} />} tone="info">
          {t('admin_analytics_select_hint', 'Select a campaign to view per-campaign analytics.')}
        </Alert>
      )}

      {campaignId && (
        <>
          {/* ── Daily chart ───────────────────────────────────────────────── */}
          {isLoading && (
            <Center paddingBlock="xl">
              <Loader size="sm" />
            </Center>
          )}

          {error && (
            <Alert icon={<IconInfoCircle size={16} />} tone="danger">
              {t('admin_analytics_load_fail', 'Failed to load analytics data.')}
            </Alert>
          )}

          {!isLoading && !error && chartData.length === 0 && (
            <Paper raised elevated padding="xl" radius="md">
              <Center>
                <Stack align="center" gap="xs">
                  <IconChartLine size={32} color="var(--mullion-color-text-muted)" />
                  <Text tone="muted" size="sm">
                    {t('admin_analytics_no_events', 'No view events recorded for this period.')}
                  </Text>
                  <Text tone="muted" size="xs">
                    {t('admin_analytics_enable_pre', 'Make sure ')}<strong>{t('admin_analytics_enable_strong', 'Enable Analytics')}</strong>{t('admin_analytics_enable_post', ' is turned on in Settings → Advanced.')}
                  </Text>
                </Stack>
              </Center>
            </Paper>
          )}

          {!isLoading && !error && chartData.length > 0 && (
            <Paper raised elevated padding="md" radius="md">
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--mullion-color-border)" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12, fill: 'var(--mullion-color-text-muted)' }}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: 'var(--mullion-color-text-muted)' }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  {/* [P81-B] The product's tooltip, by the framework tooltip's own ground and edge. */}
                  <ChartTooltip
                    contentStyle={{
                      background: 'var(--mullion-tooltip-bg)',
                      border: '1px solid var(--mullion-tooltip-bd)',
                      borderRadius: 8,
                      fontSize: 13,
                    }}
                  />
                  {/* [P81-B] Two series told apart by dash rather than hue (designer, 2026-11-08, rule 27's principle):
                      the legend draws each line's own dash, and its labels are in the text ink. */}
                  <Legend
                    iconType="plainline"
                    wrapperStyle={{ fontSize: 13 }}
                    formatter={(label) => <span style={{ color: 'var(--mullion-color-text)' }}>{label}</span>}
                  />
                  <Line
                    type="monotone"
                    dataKey="Views"
                    name={t('admin_analytics_legend_views', 'Views')}
                    stroke="var(--mullion-color-primary-stroke)"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Unique"
                    name={t('admin_analytics_legend_unique', 'Unique')}
                    stroke="var(--mullion-color-text-muted)"
                    strokeDasharray="6 4"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </Paper>
          )}

          {/* ── Media Performance table ──────────────────────────────────── */}
          <Paper raised elevated padding="md" radius="md">
            <Stack gap="sm">
              <Title order={5} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <IconPhoto size={16} />
                {t('admin_analytics_media_perf', 'Media Performance')}
              </Title>
              {mediaLoading && (
                <Center paddingBlock="md">
                  <Loader size="xs" />
                </Center>
              )}
              {!mediaLoading && mediaItems.length === 0 && (
                <Text size="sm" tone="muted">
                  {t('admin_analytics_no_media', 'No per-media events recorded for this period. Lightbox interactions with media IDs will appear here.')}
                </Text>
              )}
              {!mediaLoading && mediaItems.length > 0 && (
                <ScrollArea>
                  <Table striped highlightOnHover withTableBorder withColumnBorders style={{ fontSize: 'var(--mullion-font-size-sm)' }}>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>{t('admin_analytics_th_media_id', 'Media ID')}</Table.Th>
                        <Table.Th style={{ textAlign: 'right' }}>{t('admin_analytics_th_views', 'Views')}</Table.Th>
                        <Table.Th style={{ textAlign: 'right' }}>{t('admin_analytics_th_lightbox', 'Lightbox Opens')}</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {mediaItems.map((item) => (
                        <Table.Tr key={item.media_id}>
                          <Table.Td>
                            <Text size="xs" font="mono">{item.media_id}</Text>
                          </Table.Td>
                          <Table.Td style={{ textAlign: 'right' }}>
                            <Badge tone="default" variant="light" size="sm">{item.views.toLocaleString()}</Badge>
                          </Table.Td>
                          <Table.Td style={{ textAlign: 'right' }}>
                            <Badge tone="default" variant="light" size="sm">{item.lightbox_opens.toLocaleString()}</Badge>
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                </ScrollArea>
              )}
            </Stack>
          </Paper>

          {/* ── Top campaigns table (system-admin only, P53-A) ────────────── */}
          {isSystemAdmin && (summaryData?.topCampaigns?.length ?? 0) > 0 && (
            <Paper raised elevated padding="md" radius="md">
              <Stack gap="sm">
                <Title order={5} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <IconChartLine size={16} />
                  {t('admin_analytics_top_campaigns', 'Top Campaigns by Views')}
                </Title>
                <Table striped highlightOnHover withTableBorder withColumnBorders style={{ fontSize: 'var(--mullion-font-size-sm)' }}>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>#</Table.Th>
                      <Table.Th>{t('admin_analytics_th_campaign', 'Campaign')}</Table.Th>
                      <Table.Th style={{ textAlign: 'right' }}>{t('admin_analytics_th_views', 'Views')}</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {summaryData!.topCampaigns.map((c, i) => (
                      <Table.Tr key={c.id}>
                        <Table.Td style={{ color: 'var(--mullion-color-text-muted)' }}>{i + 1}</Table.Td>
                        <Table.Td>{c.title}</Table.Td>
                        <Table.Td style={{ textAlign: 'right' }}>
                          <Badge tone="default" variant="light" size="sm">{c.views.toLocaleString()}</Badge>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Stack>
            </Paper>
          )}
        </>
      )}
    </Stack>
  );
}

setMullionDebugDisplayName(AnalyticsDashboard, 'AdminPanel:AnalyticsDashboard');
