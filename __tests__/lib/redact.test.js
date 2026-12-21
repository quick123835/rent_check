/**
 * @jest-environment node
 */
// 合約個資遮蔽：姓名、身分證、電話、Email、帳號、出生日期、地址
import { redactContract, describeCounts } from "@/lib/redact";
import { SAMPLE_CONTRACT } from "@/lib/mock";

describe("redactContract", () => {
  test("從標籤找出姓名，全文同名都遮蔽", () => {
    const { text, counts } = redactContract("出租人：王大明\n承租人：林小美\n第九條 王大明應於每月五日前通知林小美。");
    expect(text).toBe("出租人：〔出租人姓名〕\n承租人：〔承租人姓名〕\n第九條 〔出租人姓名〕應於每月五日前通知〔承租人姓名〕。");
    expect(counts).toEqual({ 姓名: 4 });
  });

  test("名字後面直接接下一個欄位也能切開", () => {
    const { text } = redactContract("連帶保證人姓名：陳志明身分證字號：B123456789");
    expect(text).toBe("連帶保證人姓名：〔保證人姓名〕身分證字號：〔身分證字號〕");
  });

  test("標籤後面不是名字（本人、同上）不遮蔽", () => {
    const input = "承租人：本人\n保證人：同上";
    expect(redactContract(input).text).toBe(input);
  });

  test("身分證字號、手機、市話、Email", () => {
    const { text, counts } = redactContract(
      "身分證 A123456789，手機 0912-345-678，電話 (02)2345-6789，信箱 amy.lin@example.com",
    );
    expect(text).toBe("身分證 〔身分證字號〕，手機 〔電話〕，電話 〔電話〕，信箱 〔Email〕");
    expect(counts).toEqual({ 身分證字號: 1, 電話: 2, Email: 1 });
  });

  test("帳號、出生日期保留標籤只遮蔽值", () => {
    const { text } = redactContract("匯入帳號：012-345678901234\n出生年月日：民國85年3月2日");
    expect(text).toBe("匯入帳號：〔帳號〕\n出生年月日：〔出生日期〕");
  });

  test("地址保留縣市與鄉鎮區，遮蔽門牌", () => {
    const { text, counts } = redactContract("租賃標的：臺北市大安區和平東路二段100巷5號3樓之1，套房一間。");
    expect(text).toBe("租賃標的：臺北市大安區〔地址〕，套房一間。");
    expect(counts).toEqual({ 地址: 1 });
  });

  test("OCR 在門牌數字前後加了空白也能遮蔽", () => {
    expect(redactContract("台北市中正區範例路 100 號 5 樓之 3，套房").text).toBe("台北市中正區〔地址〕，套房");
  });

  test("租金、日期等數字不會被誤判", () => {
    const input = "租金每月新台幣15000元，自民國115年1月1日起，押金30000元，電費每度5元。";
    expect(redactContract(input)).toEqual({ text: input, counts: {}, total: 0 });
  });

  test("範例合約：虛構的姓名與地址都會被遮蔽，條款內容不受影響", () => {
    const { text, counts } = redactContract(SAMPLE_CONTRACT);
    expect(counts).toEqual({ 姓名: 4, 地址: 1 });
    expect(text).not.toMatch(/王大明|陳小華|範例路/);
    expect(text).toContain("第四條 押金：乙方應於簽約時支付押金新台幣三萬六千元");
  });

  test("門牌已經是 ○ 的地址不需要遮蔽", () => {
    const input = "租賃標的：台北市大安區○○路○段○號○樓";
    expect(redactContract(input).text).toBe(input);
  });

  test("遮蔽後再跑一次結果不變", () => {
    const once = redactContract("出租人：王大明 電話：0912345678 地址：新北市板橋區文化路一段1號").text;
    expect(redactContract(once)).toEqual({ text: once, counts: {}, total: 0 });
  });
});

test("describeCounts 組成提示文字", () => {
  expect(describeCounts({ 姓名: 2, 電話: 1 })).toBe("姓名 2、電話 1");
});
