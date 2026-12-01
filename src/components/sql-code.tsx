"use client";

import { Highlight, themes } from "prism-react-renderer";
import { useTheme } from "next-themes";

export function SqlCode({ code }: { code: string }) {
  const { resolvedTheme } = useTheme();
  return (
    <Highlight code={code.trim()} language="sql" theme={resolvedTheme === "dark" ? themes.nightOwl : themes.github}>
      {({ className, style, tokens, getLineProps, getTokenProps }) => (
        <pre
          className={`${className} max-h-[28rem] overflow-auto rounded-xl border p-4 font-mono text-[12.5px] leading-relaxed`}
          style={style}
          tabIndex={0}
          aria-label="SQL source"
        >
          {tokens.map((line, i) => {
            const { key: _lk, ...lineProps } = getLineProps({ line, key: i }) as { key?: unknown } & Record<string, unknown>;
            void _lk;
            return (
              <div key={i} {...lineProps}>
                <span className="mr-4 inline-block w-7 text-right opacity-35 select-none">{i + 1}</span>
                {line.map((token, k) => {
                  const { key: _tk, ...tokenProps } = getTokenProps({ token, key: k }) as { key?: unknown } & Record<string, unknown>;
                  void _tk;
                  return <span key={k} {...tokenProps} />;
                })}
              </div>
            );
          })}
        </pre>
      )}
    </Highlight>
  );
}
