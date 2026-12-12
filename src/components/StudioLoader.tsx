import { motion } from 'framer-motion';

export default function StudioLoader({ label = 'Preparing the Tile Studio' }: { label?: string }) {
  return (
    <div className="grid h-[100dvh] place-items-center bg-ivory">
      <div className="flex flex-col items-center gap-6">
        <div className="grid grid-cols-2 gap-1">
          {[0, 1, 2, 3].map((i) => (
            <motion.span
              key={i}
              className="block h-5 w-5"
              style={{ background: ['#A66F4D', '#292A26', '#C9BBA7', '#8C7863'][i] }}
              animate={{ opacity: [0.25, 1, 0.25] }}
              transition={{ duration: 1.4, repeat: Infinity, delay: [0, 0.35, 1.05, 0.7][i] }}
            />
          ))}
        </div>
        <p className="eyebrow">{label}</p>
      </div>
    </div>
  );
}
