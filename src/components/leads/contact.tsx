import type { UseFormReturn } from "react-hook-form";
import { sizes, type Contact } from "../../../shared/leads";
export function ContactFields({
  form,
  tier,
  descriptionLimit = 1000,
}: {
  form: UseFormReturn<Contact>;
  tier?: string;
  descriptionLimit?: number;
}) {
  const {
    register,
    formState: { errors },
  } = form;
  return (
    <>
      <label>
        组织名称
        <input
          required
          maxLength={128}
          placeholder="企业、学校或机构全称"
          {...register("name")}
        />
      </label>
      <div className="pair">
        <label>
          联系人姓名
          <input
            required
            autoComplete="name"
            maxLength={64}
            {...register("contact")}
          />
        </label>
        <label>
          手机号码
          <input
            required
            type="tel"
            autoComplete="tel"
            pattern="[+]?[0-9]{7,15}"
            maxLength={16}
            {...register("phone")}
          />
        </label>
      </div>
      <div className="pair">
        <label>
          工作邮箱
          <input
            type="email"
            required
            autoComplete="email"
            maxLength={128}
            {...register("email")}
          />
        </label>
        {tier ? (
          <label>
            意向购买人数
            <input readOnly value={tier + " 人档"} />
            <input type="hidden" value="" {...register("size")} />
          </label>
        ) : (
          <label>
            预计使用人数（选填）
            <select {...register("size")}>
              <option value="">请选择</option>
              {sizes.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <label>
        需求描述（选填）
        <textarea
          rows={3}
          maxLength={descriptionLimit}
          placeholder="您希望解决什么培训或考试问题？"
          {...register("description")}
        />
      </label>
      {Object.values(errors).map((e) => (
        <span role="alert" key={e.message}>
          {e.message}
        </span>
      ))}
    </>
  );
}
