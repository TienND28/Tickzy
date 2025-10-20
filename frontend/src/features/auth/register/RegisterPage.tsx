import React from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useAppDispatch, useAppSelector } from "../../../hooks/reduxHooks";
import { registerUser } from "../authSlice";
import { useNavigate } from "react-router-dom"; // <-- import useNavigate
import "./register.scss";

type RegisterForm = {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
};

const schema = yup.object({
  name: yup.string().required("Vui lòng nhập tên"),
  email: yup.string().email("Email không hợp lệ").required("Bắt buộc"),
  password: yup.string().min(6, "Mật khẩu tối thiểu 6 ký tự").required("Bắt buộc"),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref("password")], "Mật khẩu không khớp")
    .required("Bắt buộc"),
});

const RegisterPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const auth = useAppSelector((s) => s.auth);
  const navigate = useNavigate(); // <-- khởi tạo navigate

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterForm>({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (data: RegisterForm) => {
    try {
      const resultAction: any = await dispatch(registerUser(data));
      if (registerUser.fulfilled.match(resultAction)) {
        alert("Đăng ký thành công!");
        navigate("/login"); // <-- chuyển về trang login
      } else {
        alert(resultAction.payload || "Đăng ký thất bại");
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="register-page">
      <div className="animated-bg">
        <div className="shape shape-1"></div>
        <div className="shape shape-2"></div>
        <div className="shape shape-3"></div>
      </div>

      <div className="register-card">
        <h2>Đăng ký tài khoản</h2>
        <form onSubmit={handleSubmit(onSubmit)}>
          <label>Tên</label>
          <input {...register("name")} placeholder="Tên người dùng" />
          {errors.name && <p className="err">{errors.name.message}</p>}

          <label>Email</label>
          <input {...register("email")} placeholder="Email" />
          {errors.email && <p className="err">{errors.email.message}</p>}

          <label>Mật khẩu</label>
          <input {...register("password")} type="password" placeholder="Mật khẩu" />
          {errors.password && <p className="err">{errors.password.message}</p>}

          <label>Xác nhận mật khẩu</label>
          <input {...register("confirmPassword")} type="password" placeholder="Xác nhận mật khẩu" />
          {errors.confirmPassword && <p className="err">{errors.confirmPassword.message}</p>}

          <button type="submit" disabled={auth.status === "loading"}>
            {auth.status === "loading" ? "Đang xử lý..." : "Đăng ký"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default RegisterPage;
