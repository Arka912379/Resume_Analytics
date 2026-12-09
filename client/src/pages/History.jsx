import PageHeading from '../components/PageHeading.jsx'
import { Link } from 'react-router-dom';
import useUserStore from '../stores/userStore.js';
import {
  Check,
  FileText,
  Search,
  FileSearch,
} from 'lucide-react';

const formatDate = (isoString) => {
  if (!isoString) return '';

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  const timeStr = date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const itemDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((today - itemDate) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return `Today, ${timeStr}`;
  if (diffDays === 1) return `Yesterday, ${timeStr}`;
  if (diffDays >= 2 && diffDays <= 6) {
    const weekday = date.toLocaleDateString('en-US', { weekday: 'long' });
    return `${weekday}, ${timeStr}`;
  }

  const month = date.toLocaleDateString('en-US', { month: 'short' });
  const day = String(date.getDate()).padStart(2, '0');
  const year = date.getFullYear();

  return `${month} ${day}, ${year}, ${timeStr}`;
};

const getActivityConfig = (type) => {
  switch (type) {
    case 'interview':
      return {
        title: 'Completed Technical Interview',
        icon: <Check className="w-4 h-4 text-black stroke-[3]" />,
        iconBg: 'bg-[#5eead4]',
        pillStyle: 'border-black',
      };
    case 'resume':
      return {
        title: 'Resume Analyzed',
        icon: <FileText className="w-4 h-4 text-black stroke-[2.5]" />,
        iconBg: 'bg-[#fde047]',
        pillStyle: 'border-black',
      };
    case 'jobFinder':
      return {
        title: 'Job Finder Search',
        icon: <Search className="w-4 h-4 text-black stroke-[2.5]" />,
        iconBg: 'bg-[#38bdf8]',
        pillStyle: 'border-black',
      };
    case 'jobDescriptionAnalysis':
      return {
        title: 'Job Description Analyzed',
        icon: <FileSearch className="w-4 h-4 text-black stroke-[2.5]" />,
        iconBg: 'bg-[#fb923c]',
        pillStyle: 'border-black',
      };
    default:
      return {
        title: 'Activity Logged',
        icon: <Check className="w-4 h-4 text-black stroke-[3]" />,
        iconBg: 'bg-gray-200',
        pillStyle: 'border-black',
      };
  }
};

export default function History() {
  const activities = useUserStore(state => state.activityHistory);
  if (!activities) return null;

  return (
    <div className="min-h-screen w-full bg-transparent px-3 pb-8 sm:px-4 lg:px-6">
      <div className="mx-auto w-full max-w-[1180px] font-sans">
        <PageHeading title="Old Activities" subtitle="View your past interviews, resume analysis, and score updates." />
        <div className="space-y-3">
          {activities.length === 0 ? (
            <div className="border-[3px] border-black bg-white p-8 text-center shadow-[4px_4px_0px_#000]">
              <p className="text-sm font-medium text-gray-500">No activities found.</p>
            </div>
          ) : (
            activities.map((activity) => {
              const config = getActivityConfig(activity.typeOfHistory);
              const formattedDate = formatDate(activity.createdAt);
              const canViewAnalysis = activity.typeOfHistory === 'jobDescriptionAnalysis' && activity._id;

              return (
                <div
                  key={activity._id}
                  className={`group relative flex items-center justify-between overflow-hidden border-[3px] border-black bg-white shadow-[4px_4px_0px_#000] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#000] ${canViewAnalysis ? 'flex-wrap gap-y-2' : ''}`}
                >
                  <div className={`flex min-w-0 flex-1 items-center gap-3.5 pl-4 py-3 pr-2 ${canViewAnalysis ? 'basis-full lg:basis-0' : ''}`}>
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[3px] border-black ${config.iconBg} shadow-[2px_2px_0px_#000]`}
                    >
                      {config.icon}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-base font-extrabold tracking-tight text-gray-950 sm:text-lg">
                        {config.title}
                      </h3>
                    </div>
                  </div>

                  {canViewAnalysis && (
                    <Link
                      to={`/jobDescription/history/${encodeURIComponent(activity._id)}`}
                      className="mx-3 mb-2 inline-flex items-center border-2 border-black bg-[#ffe74a] px-3 py-1.5 text-sm font-bold shadow-[2px_2px_0_#111] focus-visible:outline-2 focus-visible:outline-offset-2 lg:mb-0"
                    >
                      Check analysis
                    </Link>
                  )}

                  <div className="relative flex shrink-0 items-stretch self-stretch">
                    <div
                      className="flex items-center bg-[#c7b9f5] px-3 py-3 pl-8 pr-4 sm:px-4"
                      style={{
                        clipPath: 'polygon(18px 0%, 100% 0%, 100% 100%, 0% 100%)',
                      }}
                    >
                      <span className="mr-2 whitespace-nowrap text-xs font-bold text-black sm:text-sm">
                        {formattedDate}
                      </span>

                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
