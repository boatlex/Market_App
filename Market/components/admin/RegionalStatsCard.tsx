import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RegionStat, DistrictStat } from '../../types';

interface RegionStatCardProps {
  region: RegionStat;
  isExpanded: boolean;
  activeOnly: boolean;
  onToggle: () => void;
}

const SUB_TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  product: { bg: 'bg-emerald-50', text: 'text-emerald-700' },
  service: { bg: 'bg-purple-50', text: 'text-purple-700' },
  job: { bg: 'bg-amber-50', text: 'text-amber-700' },
  seekJob: { bg: 'bg-blue-50', text: 'text-blue-700' },
};

export default function RegionStatCard({
  region,
  isExpanded,
  activeOnly,
  onToggle,
}: RegionStatCardProps) {
  const products = Number(region.products ?? 0);
  const availableProducts = Number(region.availableProducts ?? 0);
  const services = Number(region.services ?? 0);
  const availableServices = Number(region.availableServices ?? 0);
  const jobs = Number(region.jobs ?? 0);
  const openJobs = Number(region.openJobs ?? 0);
  const jobSeekers = Number(region.jobSeekers ?? 0);
  const activeJobSeekers = Number(region.activeJobSeekers ?? 0);
  const districts = Array.isArray(region.districts) ? region.districts : [];

  const activeTotal =
    availableProducts + availableServices + openJobs + activeJobSeekers;

  const displayedTotal = activeOnly ? activeTotal : Number(region.total ?? 0);

  return (
    <View className="bg-white rounded-2xl border border-gray-200 mb-3 overflow-hidden">
      {/* Region Header (Totals Only) */}
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onToggle}
        className="p-4"
      >
        <View className="flex-row justify-between items-center mb-3">
          <View className="flex-row items-center flex-1 pr-2">
            <View className="w-9 h-9 rounded-xl bg-blue-50 items-center justify-center mr-3">
              <Ionicons name="location" size={18} color="#2563EB" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold text-gray-900">
                {region.region || 'Unspecified Region'}
              </Text>
              <Text className="text-xs text-gray-500 mt-0.5">
                {districts.length}{' '}
                {districts.length === 1 ? 'District' : 'Districts'}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center">
            <View className="bg-blue-50 px-2.5 py-1 rounded-full mr-2">
              <Text className="text-xs font-bold text-blue-700">
                {displayedTotal.toLocaleString()}
              </Text>
            </View>
            <Ionicons
              name={isExpanded ? 'chevron-up' : 'chevron-down'}
              size={18}
              color="#6B7280"
            />
          </View>
        </View>

        {/* 4-Column Metric Pills (Clean Counts Only) */}
        <View className="flex-row justify-between bg-gray-50 rounded-xl p-2.5">
          <MetricBadge
            label="Products"
            value={activeOnly ? availableProducts : products}
            subValue={
              activeOnly
                ? `of ${products}`
                : `${availableProducts} avail`
            }
            color="text-emerald-700"
          />
          <MetricBadge
            label="Services"
            value={activeOnly ? availableServices : services}
            subValue={
              activeOnly
                ? `of ${services}`
                : `${availableServices} avail`
            }
            color="text-purple-700"
          />
          <MetricBadge
            label="Jobs"
            value={activeOnly ? openJobs : jobs}
            subValue={
              activeOnly ? `of ${jobs}` : `${openJobs} open`
            }
            color="text-amber-700"
          />
          <MetricBadge
            label="Seekers"
            value={activeOnly ? activeJobSeekers : jobSeekers}
            subValue={
              activeOnly
                ? `of ${jobSeekers}`
                : `${activeJobSeekers} active`
            }
            color="text-blue-700"
          />
        </View>
      </TouchableOpacity>

      {/* Expandable District & Community Breakdown */}
      {isExpanded && (
        <View className="border-t border-gray-100 bg-gray-50/70 px-4 py-2">
          {districts.length === 0 ? (
            <Text className="text-xs text-gray-400 py-2 text-center">
              No district data recorded
            </Text>
          ) : (
            districts.map((dist, idx) => (
              <DistrictRow
                key={`${region.region}-${dist.district}-${idx}`}
                district={dist}
                activeOnly={activeOnly}
                isLast={idx === districts.length - 1}
              />
            ))
          )}
        </View>
      )}
    </View>
  );
}

function DistrictRow({
  district,
  activeOnly,
  isLast,
}: {
  district: DistrictStat & { locations?: any[] };
  activeOnly: boolean;
  isLast: boolean;
}) {
  const products = Number(district.products ?? 0);
  const availableProducts = Number(district.availableProducts ?? 0);
  const services = Number(district.services ?? 0);
  const availableServices = Number(district.availableServices ?? 0);
  const jobs = Number(district.jobs ?? 0);
  const openJobs = Number(district.openJobs ?? 0);
  const jobSeekers = Number(district.jobSeekers ?? 0);
  const activeJobSeekers = Number(district.activeJobSeekers ?? 0);

  const activeTotal =
    availableProducts + availableServices + openJobs + activeJobSeekers;

  const locations = Array.isArray(district.locations)
    ? district.locations.filter((loc) => {
        const locActiveTotal =
          Number(loc.availableProducts ?? 0) +
          Number(loc.availableServices ?? 0) +
          Number(loc.openJobs ?? 0) +
          Number(loc.activeJobSeekers ?? 0);
        return activeOnly ? locActiveTotal > 0 : Number(loc.total ?? 0) > 0;
      })
    : [];

  return (
    <View className={`py-2.5 ${!isLast ? 'border-b border-gray-200/70' : ''}`}>
      {/* District Header (Totals Only) */}
      <View className="flex-row justify-between items-center mb-1.5">
        <Text className="text-xs font-semibold text-gray-800 flex-1 pr-2">
          {district.district || 'Unspecified District'}
        </Text>
        <Text className="text-xs font-bold text-gray-600">
          {activeOnly
            ? `Active: ${activeTotal.toLocaleString()}`
            : `Total: ${Number(district.total ?? 0).toLocaleString()}`}
        </Text>
      </View>

      {/* District Category Breakdown (Counts Only) */}
      <View className="flex-row flex-wrap gap-x-4 gap-y-1">
        <Text className="text-[11px] text-gray-600">
          Products:{' '}
          <Text className="font-semibold text-gray-900">
            {activeOnly ? availableProducts : products}
          </Text>{' '}
          <Text className="text-emerald-700 font-medium">
            {activeOnly
              ? `(${products} total)`
              : `(${availableProducts} avail)`}
          </Text>
        </Text>
        <Text className="text-[11px] text-gray-600">
          Services:{' '}
          <Text className="font-semibold text-gray-900">
            {activeOnly ? availableServices : services}
          </Text>{' '}
          <Text className="text-purple-700 font-medium">
            {activeOnly
              ? `(${services} total)`
              : `(${availableServices} avail)`}
          </Text>
        </Text>
        <Text className="text-[11px] text-gray-600">
          Jobs:{' '}
          <Text className="font-semibold text-gray-900">
            {activeOnly ? openJobs : jobs}
          </Text>{' '}
          <Text className="text-amber-700 font-medium">
            {activeOnly ? `(${jobs} total)` : `(${openJobs} open)`}
          </Text>
        </Text>
        <Text className="text-[11px] text-gray-600">
          Seekers:{' '}
          <Text className="font-semibold text-gray-900">
            {activeOnly ? activeJobSeekers : jobSeekers}
          </Text>{' '}
          <Text className="text-blue-700 font-medium">
            {activeOnly
              ? `(${jobSeekers} total)`
              : `(${activeJobSeekers} active)`}
          </Text>
        </Text>
      </View>

      {/* Communities / Locations Card (ONLY place with Subcategories & Specific Item Names) */}
      {locations.length > 0 && (
        <View className="mt-2 pt-2 border-t border-gray-200/50">
          <Text className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
            Communities / Locations ({locations.length})
          </Text>
          <View className="gap-y-1.5">
            {locations.map((loc, idx) => {
              const locTotal = activeOnly
                ? Number(loc.availableProducts ?? 0) +
                  Number(loc.availableServices ?? 0) +
                  Number(loc.openJobs ?? 0) +
                  Number(loc.activeJobSeekers ?? 0)
                : Number(loc.total ?? 0);

              const visibleSubs = Array.isArray(loc.subcategories)
                ? loc.subcategories.filter((s: any) =>
                    activeOnly
                      ? Number(s.activeCount ?? 0) > 0
                      : Number(s.total ?? 0) > 0
                  )
                : [];

              return (
                <View
                  key={`${district.district}-${loc.location}-${idx}`}
                  className="w-full bg-white border border-gray-200 rounded-xl px-2.5 py-2"
                >
                  <View className="flex-row items-center justify-between">
                    <Text className="text-[11px] font-bold text-gray-800 flex-1 pr-2">
                                         {loc.location || 'Unspecified'}
                    </Text>
                    <Text className="text-[11px] font-extrabold text-blue-700">
                      {locTotal.toLocaleString()}
                    </Text>
                  </View>

                  <Text className="text-[9px] text-gray-500 mt-0.5">
                    P:{activeOnly ? loc.availableProducts ?? 0 : loc.products ?? 0} • S:
                    {activeOnly ? loc.availableServices ?? 0 : loc.services ?? 0} • J:
                    {activeOnly ? loc.openJobs ?? 0 : loc.jobs ?? 0} • JS:
                    {activeOnly ? loc.activeJobSeekers ?? 0 : loc.jobSeekers ?? 0}
                  </Text>

                  {/* Same-Line Subcategory (Left) & Specific Item Names (Right) */}
                  {visibleSubs.length > 0 && (
                    <View className="gap-y-1.5 mt-1.5 pt-1.5 border-t border-gray-100">
                      {visibleSubs.map((sub: any, sIdx: number) => {
                        const style = SUB_TYPE_COLORS[sub.type] || {
                          bg: 'bg-gray-100',
                          text: 'text-gray-700',
                        };
                        const subCount = activeOnly
                          ? Number(sub.activeCount ?? 0)
                          : Number(sub.total ?? 0);

                        const itemNames = Array.isArray(sub.items)
                          ? sub.items
                              .map((it: any) =>
                                it.count > 1
                                  ? `${it.name} (${it.count})`
                                  : it.name
                              )
                              .join(', ')
                          : '';

                        return (
                          <View
                            key={`${loc.location}-${sub.type}-${sub.name}-${sIdx}`}
                            className="flex-row items-center justify-between gap-2"
                          >
                            {/* Left: Subcategory Pill */}
                            <View
                              className={`${style.bg} px-2 py-0.5 rounded-md shrink-0`}
                            >
                              <Text
                                className={`text-[9px] font-semibold capitalize ${style.text}`}
                              >
                                {sub.name} ({subCount})
                              </Text>
                            </View>

                            {/* Right: Specific Product / Service / Job Name */}
                            {itemNames.length > 0 && (
                              <Text
                                className="text-[10px] font-medium text-gray-700 text-right flex-1"
                                numberOfLines={1}
                              >
                                {itemNames}
                              </Text>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

function MetricBadge({
  label,
  value,
  subValue,
  color,
}: {
  label: string;
  value: number;
  subValue?: string;
  color: string;
}) {
  return (
    <View className="items-center flex-1">
      <Text className={`text-sm font-bold ${color}`}>
        {Number(value ?? 0).toLocaleString()}
      </Text>
      <Text className="text-[10px] text-gray-500 mt-0.5">{label}</Text>
      {subValue && (
        <Text className="text-[9px] font-medium text-gray-500 mt-0.5">
          {subValue}
        </Text>
      )}
    </View>
  );
}

