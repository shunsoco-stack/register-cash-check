import Link from "next/link";
import { Icon } from "@/components/Icon";

export default function AboutPage() {
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>このデモについて</h1>
          <p className="page-description">
            小さな店舗で、開店前と閉店後の現金をレジごとに確認するための点検ノートです。
          </p>
        </div>
      </div>
      <div className="stack">
        <section className="panel stack">
          <h2>デモ用の架空データです</h2>
          <p>初回には「（架空）西口ストア」の点検記録を、日本時間を基準に生成します。</p>
        </section>
        <section className="panel stack">
          <h2>点検の判定</h2>
          <p>
            過不足は実際の残高から想定残高を引いた金額です。差額の絶対値がレジの設定値を超えたときに表示します。
          </p>
          <p>釣銭は1,000円札と硬貨を合計します。レジに設定した下限との差が補充の目安です。</p>
        </section>
        <section className="panel stack">
          <h2>保存先</h2>
          <p>点検記録とレジの設定は、利用中のブラウザの localStorage（rcc:v1）に保存します。</p>
          <Link className="text-link" href="/backup">
            バックアップ画面へ <Icon name="arrow" size={17} />
          </Link>
        </section>
        <section className="panel stack">
          <h2>作者</h2>
          <p>きんじょー</p>
        </section>
      </div>
    </>
  );
}
