
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  BarChart3,
  LockKeyhole,
  PackagePlus,
  RotateCcw,
  Share2,
  ShoppingBag,
  Store,
  Clock3,
} from "lucide-react";

const QUICK_ACTIONS = [
  {
    title: "Add Sales",
    description: "Record a new sale",
    icon: ShoppingBag,
    iconColor: "#00BC6D",
    background: "#C7FFE7",
    href: "/vendor/sales/new",
  },
  {
    title: "Return Sales",
    description: "Manage returned sales",
    icon: RotateCcw,
    iconColor: "#EF3D3D",
    background: "#FFE0E0",
    href: "/vendor/returns",
  },
  {
    title: "Predictive Analysis",
    description: "Understand future trends",
    icon: BarChart3,
    iconColor: "#5500FF",
    background: "#ECE3FF",
    comingSoon: true,
  },
  {
    title: "Add New Stock",
    description: "Update your inventory",
    icon: PackagePlus,
    iconColor: "#F75274",
    background: "#FFE6EB",
    href: "/vendor/products/add",
  },
  {
    title: "Share Inventory",
    description: "Share your products",
    icon: Share2,
    iconColor: "#F4781F",
    background: "#FFE6D4",
    href: "/vendor/products/share",
  },
  {
    title: "Business Profile",
    description: "Manage your store",
    icon: Store,
    iconColor: "#044395",
    background: "#DCEBFF",
    href: "/vendor/business-profile",
  },
];

function QuickActionCard({
  action,
  isComplete,
  onProfileBlocked,
}) {
  const navigate = useNavigate();
  const Icon = action.icon;

 const isLocked = !isComplete && !action.comingSoon;

  const handleClick = (event) => {
    if (action.comingSoon) {
      event.preventDefault();
      return;
    }

    if (isLocked) {
      event.preventDefault();

      if (onProfileBlocked) {
        onProfileBlocked();
      } else {
        navigate("/vendor/business-profile");
      }
    }
  };

  const content = (
    <>
      <div className="relative mb-3">
        <div
          className="flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105"
          style={{
            backgroundColor: action.background,
            opacity: action.comingSoon ? 0.55 : 1,
          }}
        >
          <Icon
            size={23}
            strokeWidth={1.9}
            style={{ color: action.iconColor }}
          />
        </div>

        {/* {isLocked && (
          <span className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-surface bg-ink text-white">
            <LockKeyhole size={10} />
          </span>
        )} */}

        {action.comingSoon && (
          <span className="absolute -top-2 -right-3 flex items-center gap-1 rounded-full bg-[#E91E63] px-2 py-1 text-[9px] font-semibold text-white">
            <Clock3 size={10} />
            Soon
          </span>
        )}
      </div>

      <div className="flex w-full items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-snug text-ink">
            {action.title}
          </p>

          <p className="mt-1 text-xs leading-relaxed text-muted">
            {action.description}
          </p>
        </div>

        {!isLocked && !action.comingSoon && (
          <ArrowUpRight
            size={16}
            className="mt-0.5 shrink-0 text-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        )}
      </div>
    </>
  );

  if (action.comingSoon) {
    return (
      <div
        aria-disabled="true"
        className="flex min-h-35 cursor-not-allowed flex-col items-start rounded-2xl border border-line bg-surface p-4 opacity-75 sm:min-h-37"
      >
        {content}
      </div>
    );
  }

  return (
    <Link
      to={action.href}
      onClick={handleClick}
      aria-disabled={isLocked}
      className="group flex min-h-35 flex-col items-start rounded-2xl border border-line bg-surface p-4 transition-all duration-200 hover:border-line-strong hover:bg-accent-soft/10 sm:min-h-37"
    >
      {content}
    </Link>
  );
}

export default function QuickActions({
  isComplete = false,
  onProfileBlocked,
  completionPercentage = 0,
}) {
  return (
    <section className="mb-9 bg-canvas flex flex-col p-5 h-max rounded-2xl">
      <div className="mb-4">
        <h2 className="text-lg font-semibold tracking-tight text-ink">
          Quick actions
        </h2>

        
      </div>

      <div className="grid grid-cols-2 gap-3 ">
        {QUICK_ACTIONS.map((action) => (
          <QuickActionCard
            key={action.title}
            action={action}
            isComplete={isComplete}
            onProfileBlocked={onProfileBlocked}
          />
        ))}
      </div>
     
    </section>
  );
}
