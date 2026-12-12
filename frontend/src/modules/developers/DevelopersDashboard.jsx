import StatCard from '../../components/StatCard';

export default function DevelopersDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Developers Portal</h1>
        <p className="mt-1 text-sm text-navy/60 dark:text-white/60">
          Aplicações, API keys, webhooks e documentação.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Aplicações" value="0" />
        <StatCard label="Pagamentos" value="0" />
        <StatCard label="Volume" value="0 AOA" />
        <StatCard label="Taxa de aprovação" value="—" />
      </div>

      <div className="rounded-xl border border-dashed border-navy/15 bg-white p-8 text-center dark:border-white/15 dark:bg-[#121a2f]">
        <p className="font-medium">Ainda não tem aplicações</p>
        <p className="mt-1 text-sm text-navy/60 dark:text-white/60">
          Na próxima etapa poderá criar aplicações e gerar chaves `pk_test_` / `sk_test_`.
        </p>
      </div>
    </div>
  );
}
