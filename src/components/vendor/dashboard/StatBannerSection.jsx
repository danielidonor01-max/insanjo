
import { useEffect, useMemo, useState } from "react";
import {
    Package,
    Wallet,
    ShoppingBag,
    RotateCcw,
} from "lucide-react";

import useCurrency from "../../../hooks/useCurrency";

const StatCard = ({ icon: Icon, title, value, description, iconBgColor, iconColor, dropBelow = false }) => (
    <div className="min-w-0 rounded-xl  flex items-center gap-4 bg-canvas p-4 transition-colors hover:scale-95  sm:p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: iconBgColor }}>
            <Icon size={19} strokeWidth={1.8} style={{ color: iconColor }} />
        </div>

        <div className="">
            <p className="text-[10px] font-medium text-muted">{title}</p>

            <div className={dropBelow ? "mt-1 flex flex-col  gap-0.5" : "mt-1 flex items-center gap-2"}>
                <p className="mt-1 truncate text-[clamp(0.65rem,3vw,1.125rem)] font-semibold tracking-tight text-ink">
                    {value}
                </p>
                <p className={dropBelow ? "text-[10px]  text-muted" : "mt-2 text-xs text-muted"}>{description}</p>
            </div>
        </div>
    </div>
);

function formatStartDate(date) {
    if (!date) return "-";

    return `Since ${new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(date)}`;
}

export default function StatBannerSection({ dashboard = {} }) {
    const products = dashboard.products ?? [];
    const records = dashboard.sales ?? [];

    const baseCurrency =
        dashboard.business?.businessProfile?.base_currency || "NGN";

    const {
        displayCurrency,
        convertAmount,
        formatCurrency,
    } = useCurrency(baseCurrency);

    const stats = useMemo(() => {
        const completedSales = records.filter(
            (item) => item.saleId != null
        );

        const returns = records.filter(
            (item) => item.returnId != null
        );

        const grossSales = completedSales.reduce(
            (total, item) =>
                total + (Number(item.totalAmount) || 0),
            0
        );

        const returnedValue = returns.reduce(
            (total, item) =>
                total +
                (Number(item.quantity) || 0) *
                (Number(item.price) || 0),
            0
        );

        const earliestSale = completedSales
            .map((item) => new Date(item.saleDate))
            .filter((date) => !Number.isNaN(date.getTime()))
            .sort((a, b) => a - b)[0] ?? null;

        return {
            netSales: grossSales - returnedValue,
            completedSales: completedSales.length,
            returns: returns.length,
            earliestSale,
        };
    }, [records]);

    const [convertedSales, setConvertedSales] = useState(null);
    const [converting, setConverting] = useState(false);

    useEffect(() => {
        let active = true;

        const convertSales = async () => {
            setConverting(true);

            const result = await convertAmount(
                stats.netSales,
                baseCurrency,
                displayCurrency
            );

            if (active) {
                setConvertedSales(result);
                setConverting(false);
            }
        };

        convertSales();

        return () => {
            active = false;
        };
    }, [
        stats.netSales,
        baseCurrency,
        displayCurrency,
        convertAmount,
    ]);

    const salesValue =
        converting || convertedSales === null
            ? "—"
            : formatCurrency(convertedSales, displayCurrency);

    const salesDescription = formatStartDate(
        stats.earliestSale
    );

    const cards = [
        {
            icon: Package,
            title: "Total Products",
            value: products.length.toLocaleString(),
            description: "Products",
            iconBgColor: "#ECE3FF",
            iconColor: "#5500FF",
        },
        {
            icon: Wallet,
            title: "Total Net Sales",
            value: salesValue,
            description: salesDescription,
            iconBgColor: "#FFE6EB",
            iconColor: "#F75274",
            dropBelow: true,
        },
        {
            icon: ShoppingBag,
            title: "Completed Sales",
            value: stats.completedSales.toLocaleString(),
            description: "Sales",
            iconBgColor: "#C7FFE7",
            iconColor: "#00BC6D",
        },
        {
            icon: RotateCcw,
            title: "Product Returns",
            value: stats.returns.toLocaleString(),
            description: "Returns",
            iconBgColor: "#FFE6D4",
            iconColor: "#EF3D3D",
        },
    ];

    return (
        <section aria-label="Business overview">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => (
                    <StatCard key={card.title} {...card} />
                ))}
            </div>
        </section>
    );
}
