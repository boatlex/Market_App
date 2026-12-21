import React from 'react';
import { View, Text } from 'react-native';
import { RegionalStatsResponse } from '../../types';

interface RegionalSummaryProps {
  summary: RegionalStatsResponse['summary'];
  activeOnly: boolean;
}

export default function RegionalSummaryCard({
  summary,
  activeOnly,
}: RegionalSummaryProps) {
  const s = summary as any;

  const totalRegions = Number(s?.totalRegions ?? 0);
  const totalDistricts = Number(s?.totalDistricts ?? 0);

  const products = Number(s?.products ?? s?.totalProducts ?? 0);
  const availableProducts = Number(s?.availableProducts ?? 0);

  const services = Number(s?.services ?? s?.totalServices ?? 0);
  const availableServices = Number(s?.availableServices ?? 0);

  const jobs = Number(s?.jobs ?? s?.totalJobs ?? 0);
  const openJobs = Number(s?.openJobs ?? 0);

  const jobSeekers = Number(s?.jobSeekers ?? s?.totalJobSeekers ?? 0);
  const activeJobSeekers = Number(s?.activeJobSeekers ?? 0);

  return (
    <View className="bg-blue-600 rounded-2xl p-4 mb-4">
      <View className="flex-row justify-between items-center mb-3">
        <Text className="text-xs font-semibold uppercase tracking-wider text-blue-100">
          {activeOnly ? 'Active National Supply' : 'National Summary'}
        </Text>
        <Text className="text-xs text-blue-100">
          {totalRegions} Regions • {totalDistricts} Districts
        </Text>
      </View>

      <View className="flex-row justify-between">
        <SummaryStat
          label="Products"
          value={activeOnly ? availableProducts : products}
          subLabel={
            activeOnly
              ? `of ${products.toLocaleString()} total`
              : `${availableProducts.toLocaleString()} avail`
          }
        />
        <SummaryStat
          label="Services"
          value={activeOnly ? availableServices : services}
          subLabel={
            activeOnly
              ? `of ${services.toLocaleString()} total`
              : `${availableServices.toLocaleString()} avail`
          }
        />
        <SummaryStat
          label="Jobs"
          value={activeOnly ? openJobs : jobs}
          subLabel={
            activeOnly
              ? `of ${jobs.toLocaleString()} total`
              : `${openJobs.toLocaleString()} open`
          }
        />
        <SummaryStat
          label="Seekers"
          value={activeOnly ? activeJobSeekers : jobSeekers}
          subLabel={
            activeOnly
              ? `of ${jobSeekers.toLocaleString()} total`
              : `${activeJobSeekers.toLocaleString()} active`
          }
        />
      </View>
    </View>
  );
}

function SummaryStat({
  label,
  value,
  subLabel,
}: {
  label: string;
  value: number;
  subLabel?: string;
}) {
  return (
    <View className="items-center flex-1">
      <Text className="text-lg font-bold text-white">
        {Number(value ?? 0).toLocaleString()}
      </Text>
      <Text className="text-[11px] text-blue-100 mt-0.5">{label}</Text>
      {subLabel && (
        <Text className="text-[10px] text-blue-200/90 mt-0.5">{subLabel}</Text>
      )}
    </View>
  );
}



// import React from 'react';
// import { View, Text } from 'react-native';
// import { RegionalStatsResponse } from '../../types';

// interface RegionalSummaryProps {
//   summary: RegionalStatsResponse['summary'];
//   activeOnly: boolean;
// }

// export default function RegionalSummaryCard({
//   summary,
//   activeOnly,
// }: RegionalSummaryProps) {
//   return (
//     <View className="bg-blue-600 rounded-2xl p-4 mb-4">
//       <View className="flex-row justify-between items-center mb-3">
//         <Text className="text-xs font-semibold uppercase tracking-wider text-blue-100">
//           {activeOnly ? 'Active National Supply' : 'National Summary'}
//         </Text>
//         <Text className="text-xs text-blue-100">
//           {summary.totalRegions} Regions • {summary.totalDistricts} Districts
//         </Text>
//       </View>

//       <View className="flex-row justify-between">
//         <SummaryStat
//           label="Products"
//           value={activeOnly ? summary.availableProducts : summary.products}
//           subLabel={
//             activeOnly
//               ? `of ${summary.products.toLocaleString()} total`
//               : `${summary.availableProducts.toLocaleString()} avail`
//           }
//         />
//         <SummaryStat
//           label="Services"
//           value={activeOnly ? summary.availableServices : summary.services}
//           subLabel={
//             activeOnly
//               ? `of ${summary.services.toLocaleString()} total`
//               : `${summary.availableServices.toLocaleString()} avail`
//           }
//         />
//         <SummaryStat
//           label="Jobs"
//           value={activeOnly ? summary.openJobs : summary.jobs}
//           subLabel={
//             activeOnly
//               ? `of ${summary.jobs.toLocaleString()} total`
//               : `${summary.openJobs.toLocaleString()} open`
//           }
//         />
//         <SummaryStat
//           label="Seekers"
//           value={activeOnly ? summary.activeJobSeekers : summary.jobSeekers}
//           subLabel={
//             activeOnly
//               ? `of ${summary.jobSeekers.toLocaleString()} total`
//               : `${summary.activeJobSeekers.toLocaleString()} active`
//           }
//         />
//       </View>
//     </View>
//   );
// }

// function SummaryStat({
//   label,
//   value,
//   subLabel,
// }: {
//   label: string;
//   value: number;
//   subLabel?: string;
// }) {
//   return (
//     <View className="items-center flex-1">
//       <Text className="text-lg font-bold text-white">
//         {value.toLocaleString()}
//       </Text>
//       <Text className="text-[11px] text-blue-100 mt-0.5">{label}</Text>
//       {subLabel && (
//         <Text className="text-[10px] text-blue-200/90 mt-0.5">{subLabel}</Text>
//       )}
//     </View>
//   );
// }
